import { Router } from "express";
import { z } from "zod";
import { prisma } from "@/config/db";
import { validate } from "@/middleware/validate";
import { authenticate } from "@/middleware/auth";
import { requireRole } from "@/middleware/rbac";
import { ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { toMeta, toSkipTake } from "@/utils/pagination";
import { paginationQuery, uuidParam } from "@/validators/common";
import { ApiError } from "@/utils/apiError";

export const adminRoutes = Router();

/**
 * Platform administration.
 *
 * Separately authorized: SUPER_ADMIN is a role with no organizationId, so
 * none of the tenant-scoped middleware applies and none of these handlers
 * can be reached by an ORG_OWNER however many wards they hold.
 */
adminRoutes.use(authenticate, requireRole("SUPER_ADMIN"));

adminRoutes.get("/summary", async (req, res) => {
  const [organizations, users, wards, voters, activeSubs, imports] = await Promise.all([
    prisma.organization.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.ward.count({ where: { deletedAt: null } }),
    prisma.voter.count({ where: { deletedAt: null } }),
    prisma.subscription.count({ where: { status: { in: ["ACTIVE", "TRIALING"] } } }),
    prisma.voterImport.count({ where: { status: "COMPLETED" } }),
  ]);

  await recordAudit(req, { action: "admin.summary.view" });

  return ok(res, {
    totals: { organizations, users, wards, voters, activeSubscriptions: activeSubs, imports },
  });
});

adminRoutes.get("/organizations", validate({ query: paginationQuery }), async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const { skip, take } = toSkipTake(page, limit);
  const where = { deletedAt: null };

  const [rows, total] = await Promise.all([
    prisma.organization.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        name: true,
        state: true,
        district: true,
        constituency: true,
        createdAt: true,
        _count: { select: { users: true, wards: true, voters: true } },
        subscriptions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { plan: true, planLabel: true, status: true, expiresAt: true, wardLimit: true },
        },
      },
    }),
    prisma.organization.count({ where }),
  ]);

  return ok(res, rows, toMeta(total, page, limit));
});

adminRoutes.get(
  "/users",
  validate({ query: paginationQuery.extend({ organizationId: z.string().uuid().optional() }) }),
  async (req, res) => {
    const { page, limit, organizationId } = req.query as unknown as {
      page: number;
      limit: number;
      organizationId?: string;
    };
    const { skip, take } = toSkipTake(page, limit);
    const where = { deletedAt: null, ...(organizationId ? { organizationId } : {}) };

    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        // No hashes, no tokens. An admin listing is still a listing of
        // people, so it carries the minimum that identifies an account.
        select: {
          id: true,
          fullName: true,
          mobile: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          organization: { select: { id: true, name: true } },
          roles: { where: { revokedAt: null }, select: { role: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    await recordAudit(req, { action: "admin.users.list", metadata: { organizationId, page } });

    return ok(res, rows, toMeta(total, page, limit));
  },
);

const statusSchema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });

adminRoutes.patch(
  "/users/:id/status",
  validate({ params: uuidParam(), body: statusSchema }),
  async (req, res) => {
    const id = String(req.params.id);
    const { status } = req.body as { status: "ACTIVE" | "SUSPENDED" };

    const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) throw ApiError.notFound("We could not find that user.");

    await prisma.user.update({ where: { id }, data: { status } });

    if (status === "SUSPENDED") {
      const { authService } = await import("@/services/auth.service");
      await authService.revokeAllSessions(id);
    }

    await recordAudit(req, {
      action: "admin.user.status",
      entityType: "User",
      entityId: id,
      metadata: { before: user.status, after: status },
    });

    return ok(res, { id, status });
  },
);

const subscriptionSchema = z.object({
  plan: z.enum(["WARDPANCH", "SARPANCH", "ASSEMBLY", "CUSTOM"]),
  planLabel: z.string().trim().min(2).max(120),
  status: z.enum(["TRIALING", "ACTIVE", "PAST_DUE", "CANCELLED", "EXPIRED"]),
  wardLimit: z.number().int().min(1).max(500),
  subIdLimit: z.number().int().min(1).max(1000),
  voterLimit: z.number().int().positive().nullable().optional(),
  expiresAt: z.coerce.date(),
});

adminRoutes.post(
  "/organizations/:id/subscription",
  validate({ params: uuidParam(), body: subscriptionSchema }),
  async (req, res) => {
    const organizationId = String(req.params.id);
    const organization = await prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
    });
    if (!organization) throw ApiError.notFound("We could not find that campaign.");

    const subscription = await prisma.subscription.create({
      data: { organizationId, ...(req.body as z.infer<typeof subscriptionSchema>) },
    });

    await recordAudit(req, {
      action: "admin.subscription.set",
      entityType: "Subscription",
      entityId: subscription.id,
      metadata: { organizationId, plan: subscription.plan, wardLimit: subscription.wardLimit },
    });

    return ok(res, subscription);
  },
);

adminRoutes.get(
  "/audit-logs",
  validate({
    query: paginationQuery.extend({
      organizationId: z.string().uuid().optional(),
      actorId: z.string().uuid().optional(),
      action: z.string().trim().max(60).optional(),
    }),
  }),
  async (req, res) => {
    const { page, limit, organizationId, actorId, action } = req.query as unknown as {
      page: number;
      limit: number;
      organizationId?: string;
      actorId?: string;
      action?: string;
    };
    const { skip, take } = toSkipTake(page, limit);
    const where = {
      ...(organizationId ? { organizationId } : {}),
      ...(actorId ? { actorId } : {}),
      ...(action ? { action: { startsWith: action } } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: { actor: { select: { id: true, fullName: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return ok(res, rows, toMeta(total, page, limit));
  },
);

/** Liveness plus the two dependencies that can fail independently. */
adminRoutes.get("/system", async (_req, res) => {
  const started = Date.now();
  let database = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "unreachable";
  }

  return ok(res, {
    database,
    databaseLatencyMs: Date.now() - started,
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    nodeVersion: process.version,
  });
});
