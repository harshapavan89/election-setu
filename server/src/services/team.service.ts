import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { hashSecret, randomMpin, randomToken, sha256 } from "@/utils/hash";
import { authService } from "./auth.service";
import { smsService } from "./sms.service";
import type { RoleName } from "@prisma/client";

const INVITE_TTL_DAYS = 7;

/** What a Sub-ID may do unless the owner says otherwise. */
const DEFAULT_SUB_ID_PERMISSIONS: Record<string, boolean> = {
  "voters.view": true,
  "voters.tag": true,
  "voters.viewMobile": false,
  "voters.export": false,
  "slips.create": false,
};

const DEFAULT_MANAGER_PERMISSIONS: Record<string, boolean> = {
  "voters.view": true,
  "voters.tag": true,
  "voters.viewMobile": true,
  "voters.export": false,
  "slips.create": true,
  "team.manageSubIds": true,
};

/**
 * Creates the login and sends the one-time MPIN.
 *
 * The MPIN is generated here, hashed immediately and returned to the caller
 * only as a delivery report — never as a value. If no SMS provider is
 * configured the response says the message did not go out, rather than
 * leaving the owner to wonder why their worker never received it.
 */
async function createMemberAccount(params: {
  organizationId: string;
  createdById: string;
  fullName: string;
  mobile: string;
  role: RoleName;
  permissions: Record<string, boolean>;
  wardIds: string[];
  mohallaId?: string | null;
}) {
  const existing = await prisma.user.findFirst({
    where: { organizationId: params.organizationId, mobile: params.mobile, deletedAt: null },
  });
  if (existing) {
    throw ApiError.conflict("Someone with that mobile number is already on this team.", {
      mobile: "This number is already in use.",
    });
  }

  const mpin = randomMpin();
  const mpinHash = await hashSecret(mpin);
  const inviteToken = randomToken(24);

  const user = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        organizationId: params.organizationId,
        fullName: params.fullName,
        mobile: params.mobile,
        mpinHash,
        mpinSetAt: new Date(),
        status: "ACTIVE",
      },
    });

    // One role row per assigned ward: the ward scope on the token is built
    // from these, so an unassigned ward simply has no row to find.
    if (params.wardIds.length) {
      await tx.userRole.createMany({
        data: params.wardIds.map((wardId) => ({
          organizationId: params.organizationId,
          userId: user.id,
          role: params.role,
          wardId,
          mohallaId: params.mohallaId ?? null,
          permissions: params.permissions as object,
          grantedById: params.createdById,
        })),
      });
    } else {
      await tx.userRole.create({
        data: {
          organizationId: params.organizationId,
          userId: user.id,
          role: params.role,
          permissions: params.permissions as object,
          grantedById: params.createdById,
        },
      });
    }

    await tx.invitation.create({
      data: {
        organizationId: params.organizationId,
        userId: user.id,
        tokenHash: sha256(inviteToken),
        createdById: params.createdById,
        expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000),
      },
    });

    return user;
  });

  const sms = await smsService.send(
    params.mobile,
    `ElectionSetu: your MPIN is ${mpin}. Do not share it with anyone.`,
  );

  return { user, mpinDelivered: sms.delivered, inviteToken };
}

interface Scope {
  organizationId: string;
}

export const teamService = {
  async listSubIds({ organizationId }: Scope) {
    const roles = await prisma.userRole.findMany({
      where: { organizationId, role: "SUB_ID", revokedAt: null },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            mobile: true,
            status: true,
            lastLoginAt: true,
            deletedAt: true,
          },
        },
        ward: { select: { id: true, number: true, name: true } },
        mohalla: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // One user may hold several ward rows; the UI shows one card per person.
    const byUser = new Map<string, {
      id: string;
      fullName: string;
      mobile: string;
      status: string;
      lastLoginAt: Date | null;
      wards: { id: string; number: string; name: string }[];
      mohallas: { id: string; name: string }[];
      permissions: Record<string, boolean>;
    }>();

    for (const role of roles) {
      if (role.user.deletedAt) continue;
      const entry = byUser.get(role.userId) ?? {
        id: role.user.id,
        fullName: role.user.fullName,
        mobile: role.user.mobile,
        status: role.user.status,
        lastLoginAt: role.user.lastLoginAt,
        wards: [],
        mohallas: [],
        permissions: {},
      };
      if (role.ward) entry.wards.push(role.ward);
      if (role.mohalla) entry.mohallas.push(role.mohalla);
      Object.assign(entry.permissions, (role.permissions ?? {}) as Record<string, boolean>);
      byUser.set(role.userId, entry);
    }

    return [...byUser.values()];
  },

  async createSubId(
    scope: Scope,
    createdById: string,
    input: {
      fullName: string;
      mobile: string;
      wardIds: string[];
      mohallaId?: string | null;
      permissions?: Record<string, boolean>;
    },
  ) {
    const [subscription, used] = await Promise.all([
      prisma.subscription.findFirst({
        where: { organizationId: scope.organizationId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.userRole.count({
        where: { organizationId: scope.organizationId, role: "SUB_ID", revokedAt: null },
      }),
    ]);

    if (subscription && used >= subscription.subIdLimit) {
      throw new ApiError(
        "SUBSCRIPTION_REQUIRED",
        `Your plan covers ${subscription.subIdLimit} Sub-IDs. Upgrade to add more.`,
      );
    }

    const result = await createMemberAccount({
      organizationId: scope.organizationId,
      createdById,
      fullName: input.fullName,
      mobile: input.mobile,
      role: "SUB_ID",
      permissions: { ...DEFAULT_SUB_ID_PERMISSIONS, ...(input.permissions ?? {}) },
      wardIds: input.wardIds,
      mohallaId: input.mohallaId,
    });

    return {
      id: result.user.id,
      fullName: result.user.fullName,
      mobile: result.user.mobile,
      status: result.user.status,
      mpinDelivered: result.mpinDelivered,
    };
  },

  async updateMember(
    scope: Scope,
    userId: string,
    input: {
      fullName?: string;
      wardIds?: string[];
      permissions?: Record<string, boolean>;
      status?: "ACTIVE" | "SUSPENDED";
    },
    role: RoleName,
    grantedById: string,
  ) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId: scope.organizationId, deletedAt: null },
    });
    if (!user) throw ApiError.notFound("We could not find that team member.");

    await prisma.$transaction(async (tx) => {
      if (input.fullName || input.status) {
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(input.fullName ? { fullName: input.fullName } : {}),
            ...(input.status ? { status: input.status } : {}),
          },
        });
      }

      if (input.wardIds) {
        // Revoke, then re-grant: an existing row is left alone only if the
        // ward is still assigned, so removing a ward really removes access.
        await tx.userRole.updateMany({
          where: { userId, role, revokedAt: null, wardId: { notIn: input.wardIds } },
          data: { revokedAt: new Date() },
        });

        for (const wardId of input.wardIds) {
          const existing = await tx.userRole.findFirst({ where: { userId, role, wardId } });
          if (existing) {
            await tx.userRole.update({
              where: { id: existing.id },
              data: {
                revokedAt: null,
                ...(input.permissions ? { permissions: input.permissions as object } : {}),
              },
            });
          } else {
            await tx.userRole.create({
              data: {
                organizationId: scope.organizationId,
                userId,
                role,
                wardId,
                permissions: (input.permissions ??
                  (role === "MANAGER" ? DEFAULT_MANAGER_PERMISSIONS : DEFAULT_SUB_ID_PERMISSIONS)) as object,
                grantedById,
              },
            });
          }
        }
      } else if (input.permissions) {
        await tx.userRole.updateMany({
          where: { userId, role, revokedAt: null },
          data: { permissions: input.permissions as object },
        });
      }
    });

    // Scope and permissions live in the access token, so an existing session
    // would keep the old ones for up to its lifetime. Ending the sessions
    // makes the change take effect now.
    await authService.revokeAllSessions(userId);

    return { id: userId };
  },

  /**
   * Revoking access is a soft delete plus a session kill. The person's
   * tagging history stays attributed — removing it would erase who did what.
   */
  async revokeMember(scope: Scope, userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId: scope.organizationId, deletedAt: null },
    });
    if (!user) throw ApiError.notFound("We could not find that team member.");

    await prisma.$transaction([
      prisma.userRole.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      prisma.user.update({
        where: { id: userId },
        data: { status: "REVOKED", deletedAt: new Date(), mpinHash: null },
      }),
      prisma.manager.updateMany({ where: { userId }, data: { deletedAt: new Date() } }),
    ]);

    await authService.revokeAllSessions(userId);
  },

  /** Issues a fresh MPIN. The old one stops working immediately. */
  async resetMpin(scope: Scope, userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId: scope.organizationId, deletedAt: null },
    });
    if (!user) throw ApiError.notFound("We could not find that team member.");

    const mpin = randomMpin();
    await prisma.user.update({
      where: { id: userId },
      data: { mpinHash: await hashSecret(mpin), mpinSetAt: new Date(), failedLoginCount: 0, lockedUntil: null },
    });
    await authService.revokeAllSessions(userId);

    const sms = await smsService.send(
      user.mobile,
      `ElectionSetu: your new MPIN is ${mpin}. Do not share it with anyone.`,
    );

    return { mpinDelivered: sms.delivered };
  },

  async listManagers({ organizationId }: Scope) {
    const managers = await prisma.manager.findMany({
      where: { organizationId, deletedAt: null },
      include: {
        user: { select: { id: true, fullName: true, mobile: true, status: true, lastLoginAt: true } },
        wards: { include: { ward: { select: { id: true, number: true, name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    return managers.map((manager) => ({
      id: manager.user.id,
      managerId: manager.id,
      fullName: manager.user.fullName,
      mobile: manager.user.mobile,
      status: manager.user.status,
      lastLoginAt: manager.user.lastLoginAt,
      designation: manager.designation,
      responsibility: manager.responsibility,
      wards: manager.wards.map((link) => link.ward),
    }));
  },

  async createManager(
    scope: Scope,
    createdById: string,
    input: {
      fullName: string;
      mobile: string;
      wardIds: string[];
      designation?: string;
      responsibility?: string;
    },
  ) {
    const result = await createMemberAccount({
      organizationId: scope.organizationId,
      createdById,
      fullName: input.fullName,
      mobile: input.mobile,
      role: "MANAGER",
      permissions: DEFAULT_MANAGER_PERMISSIONS,
      wardIds: input.wardIds,
    });

    const manager = await prisma.manager.create({
      data: {
        organizationId: scope.organizationId,
        userId: result.user.id,
        designation: input.designation ?? null,
        responsibility: input.responsibility ?? null,
        wards: { create: input.wardIds.map((wardId) => ({ wardId })) },
      },
    });

    return {
      id: result.user.id,
      managerId: manager.id,
      fullName: result.user.fullName,
      mobile: result.user.mobile,
      mpinDelivered: result.mpinDelivered,
    };
  },

  async updateManager(
    scope: Scope,
    userId: string,
    input: {
      fullName?: string;
      designation?: string;
      responsibility?: string;
      wardIds?: string[];
      status?: "ACTIVE" | "SUSPENDED";
    },
    grantedById: string,
  ) {
    const manager = await prisma.manager.findFirst({
      where: { userId, organizationId: scope.organizationId, deletedAt: null },
    });
    if (!manager) throw ApiError.notFound("We could not find that manager.");

    await prisma.manager.update({
      where: { id: manager.id },
      data: {
        ...(input.designation !== undefined ? { designation: input.designation } : {}),
        ...(input.responsibility !== undefined ? { responsibility: input.responsibility } : {}),
        ...(input.wardIds
          ? {
              wards: {
                deleteMany: {},
                create: input.wardIds.map((wardId) => ({ wardId })),
              },
            }
          : {}),
      },
    });

    await this.updateMember(
      scope,
      userId,
      { fullName: input.fullName, wardIds: input.wardIds, status: input.status },
      "MANAGER",
      grantedById,
    );

    return { id: userId, managerId: manager.id };
  },
};
