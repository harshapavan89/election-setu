import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { hashSecret, randomToken, sha256, verifySecret } from "@/utils/hash";
import { refreshExpiryDate, signAccessToken, type AccessTokenClaims } from "@/utils/tokens";
import type { RoleName, User } from "@prisma/client";
import crypto from "node:crypto";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

interface RequestMeta {
  ip?: string | null;
  userAgent?: string | null;
}

/** Builds the token claims from the user's current roles. */
async function buildClaims(userId: string): Promise<AccessTokenClaims> {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    include: { roles: { where: { revokedAt: null } } },
  });

  if (!user) throw ApiError.unauthenticated();
  if (user.status !== "ACTIVE") {
    throw ApiError.forbidden("This account is not active. Ask your admin to re-enable it.");
  }

  const roles = user.roles.map((role) => role.role as RoleName);
  const wardIds = user.roles.map((r) => r.wardId).filter((id): id is string => Boolean(id));
  const permissions = user.roles.reduce<Record<string, boolean>>((acc, role) => {
    Object.assign(acc, (role.permissions ?? {}) as Record<string, boolean>);
    return acc;
  }, {});

  return { sub: user.id, organizationId: user.organizationId, roles, wardIds, permissions };
}

async function issueRefreshToken(userId: string, familyId: string, meta: RequestMeta) {
  const token = randomToken(32);
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: sha256(token),
      familyId,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
      ipAddress: meta.ip ?? null,
      expiresAt: refreshExpiryDate(),
    },
  });
  return token;
}

/**
 * Both failure paths — unknown mobile and wrong secret — must look the same
 * to the caller, or the endpoint becomes a way to discover who has an
 * account. The work is done either way and the message is identical.
 */
function invalidCredentials(): never {
  throw new ApiError("UNAUTHENTICATED", "That mobile number and password do not match.");
}

async function assertNotLocked(user: User) {
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new ApiError(
      "ACCOUNT_LOCKED",
      "Too many failed attempts. Try again in a few minutes.",
      undefined,
      { lockedUntil: user.lockedUntil.toISOString() },
    );
  }
}

async function registerFailure(user: User) {
  const failedLoginCount = user.failedLoginCount + 1;
  const lock = failedLoginCount >= MAX_FAILED_ATTEMPTS;
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginCount: lock ? 0 : failedLoginCount,
      lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : user.lockedUntil,
    },
  });
}

async function registerSuccess(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
}

export const authService = {
  async register(input: {
    fullName: string;
    mobile: string;
    password: string;
    email?: string;
    organizationName: string;
    state?: string;
    district?: string;
    constituency?: string;
  }, meta: RequestMeta) {
    const slugBase = input.organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "campaign";

    const passwordHash = await hashSecret(input.password);

    const { user, organization } = await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: input.organizationName,
          slug: `${slugBase}-${crypto.randomBytes(3).toString("hex")}`,
          state: input.state ?? null,
          district: input.district ?? null,
          constituency: input.constituency ?? null,
        },
      });

      const user = await tx.user.create({
        data: {
          organizationId: organization.id,
          fullName: input.fullName,
          mobile: input.mobile,
          email: input.email ?? null,
          passwordHash,
          status: "ACTIVE",
        },
      });

      await tx.userRole.create({
        data: { organizationId: organization.id, userId: user.id, role: "ORG_OWNER" },
      });

      // A campaign starts on a 14-day trial of one ward, not on nothing:
      // every ward-limit check downstream expects a subscription row.
      await tx.subscription.create({
        data: {
          organizationId: organization.id,
          plan: "WARDPANCH",
          planLabel: "Trial",
          status: "TRIALING",
          wardLimit: 1,
          subIdLimit: 3,
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });

      await tx.electionSetting.create({ data: { organizationId: organization.id } });

      return { user, organization };
    });

    const claims = await buildClaims(user.id);
    const refreshToken = await issueRefreshToken(user.id, crypto.randomUUID(), meta);

    return { accessToken: signAccessToken(claims), refreshToken, user, organization };
  },

  async loginWithPassword(mobile: string, password: string, meta: RequestMeta) {
    const user = await prisma.user.findFirst({ where: { mobile, deletedAt: null } });
    if (!user) {
      await verifySecret(null, password); // keep the timing even
      invalidCredentials();
    }

    await assertNotLocked(user);

    if (!(await verifySecret(user.passwordHash, password))) {
      await registerFailure(user);
      invalidCredentials();
    }

    const claims = await buildClaims(user.id);
    await registerSuccess(user.id);
    const refreshToken = await issueRefreshToken(user.id, crypto.randomUUID(), meta);

    return { accessToken: signAccessToken(claims), refreshToken, userId: user.id };
  },

  async loginWithMpin(mobile: string, mpin: string, meta: RequestMeta) {
    const user = await prisma.user.findFirst({ where: { mobile, deletedAt: null } });
    if (!user) {
      await verifySecret(null, mpin);
      invalidCredentials();
    }

    await assertNotLocked(user);

    if (!(await verifySecret(user.mpinHash, mpin))) {
      await registerFailure(user);
      invalidCredentials();
    }

    const claims = await buildClaims(user.id);
    await registerSuccess(user.id);
    const refreshToken = await issueRefreshToken(user.id, crypto.randomUUID(), meta);

    return { accessToken: signAccessToken(claims), refreshToken, userId: user.id };
  },

  /**
   * Rotation with reuse detection.
   *
   * Presenting a token that was already replaced is the signature of a stolen
   * copy being replayed, so the whole family — every token descended from
   * that sign-in — is revoked and the user must sign in again.
   */
  async refresh(presented: string, meta: RequestMeta) {
    const tokenHash = sha256(presented);
    const existing = await prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!existing) throw ApiError.unauthenticated("Please sign in again.");

    if (existing.revokedAt || existing.replacedById) {
      await prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw ApiError.unauthenticated("Your session was ended for safety. Please sign in again.");
    }

    if (existing.expiresAt < new Date()) {
      throw ApiError.unauthenticated("Your session expired. Please sign in again.");
    }

    const claims = await buildClaims(existing.userId);
    const next = randomToken(32);

    await prisma.$transaction(async (tx) => {
      const created = await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: sha256(next),
          familyId: existing.familyId,
          userAgent: meta.userAgent?.slice(0, 255) ?? null,
          ipAddress: meta.ip ?? null,
          expiresAt: refreshExpiryDate(),
        },
      });
      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date(), replacedById: created.id },
      });
    });

    return { accessToken: signAccessToken(claims), refreshToken: next, userId: existing.userId };
  },

  async logout(presented: string | undefined, userId: string | undefined) {
    if (presented) {
      const existing = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(presented) } });
      if (existing) {
        await prisma.refreshToken.updateMany({
          where: { familyId: existing.familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return;
      }
    }
    if (userId) {
      await prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  },

  /** Signs a user out of every device — used when access is revoked. */
  async revokeAllSessions(userId: string) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async me(userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        organization: {
          include: {
            subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
        roles: { where: { revokedAt: null } },
      },
    });

    if (!user) throw ApiError.unauthenticated();

    const subscription = user.organization?.subscriptions[0] ?? null;

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        mobile: user.mobile,
        email: user.email,
        locale: user.locale,
        avatarUrl: null,
        biometricEnabled: user.biometricEnabled,
        notificationsEnabled: user.notificationsEnabled,
      },
      organization: user.organization
        ? {
            id: user.organization.id,
            name: user.organization.name,
            constituency: user.organization.constituency,
          }
        : null,
      roles: user.roles.map((role) => ({
        role: role.role,
        wardId: role.wardId,
        permissions: (role.permissions ?? {}) as Record<string, boolean>,
      })),
      subscription: subscription
        ? {
            plan: subscription.plan,
            planLabel: subscription.planLabel,
            status: subscription.status,
            expiresAt: subscription.expiresAt,
            wardLimit: subscription.wardLimit,
          }
        : null,
    };
  },

  async acceptInvite(token: string, mpin: string) {
    const invite = await prisma.invitation.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: true },
    });

    if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
      throw ApiError.validation("This invitation is no longer valid. Ask your admin to resend it.");
    }

    const mpinHash = await hashSecret(mpin);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: invite.userId },
        data: { mpinHash, mpinSetAt: new Date(), status: "ACTIVE" },
      }),
      prisma.invitation.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } }),
    ]);

    return { userId: invite.userId };
  },

  async setMpin(userId: string, mpin: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { mpinHash: await hashSecret(mpin), mpinSetAt: new Date() },
    });
  },

  async changePassword(userId: string, currentPassword: string, password: string) {
    const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw ApiError.unauthenticated();

    if (!(await verifySecret(user.passwordHash, currentPassword))) {
      throw ApiError.validation("Your current password is not correct.", {
        currentPassword: "That is not your current password.",
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashSecret(password) },
    });

    // A password change ends every other session.
    await this.revokeAllSessions(userId);
  },
};
