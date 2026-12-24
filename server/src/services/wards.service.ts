import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";

interface Scope {
  organizationId: string;
  wardIds: string[];
}

function scopedWhere({ organizationId, wardIds }: Scope) {
  return { organizationId, deletedAt: null, ...(wardIds.length ? { id: { in: wardIds } } : {}) };
}

export const wardsService = {
  async list(scope: Scope) {
    return prisma.ward.findMany({
      where: scopedWhere(scope),
      orderBy: { number: "asc" },
      select: {
        id: true,
        number: true,
        name: true,
        voterCount: true,
        greenCount: true,
        redCount: true,
        yellowCount: true,
        untaggedCount: true,
      },
    });
  },

  /**
   * Creating a ward is capped by the plan. The check and the insert run in
   * one transaction so two requests cannot both pass the count and leave
   * the campaign one ward over its limit.
   */
  async create(organizationId: string, input: { number: string; name: string }) {
    return prisma.$transaction(async (tx) => {
      const [subscription, used] = await Promise.all([
        tx.subscription.findFirst({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
        tx.ward.count({ where: { organizationId, deletedAt: null } }),
      ]);

      if (!subscription || (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING")) {
        throw new ApiError("SUBSCRIPTION_REQUIRED", "Your plan is not active. Renew to add wards.");
      }

      if (used >= subscription.wardLimit) {
        throw new ApiError(
          "SUBSCRIPTION_REQUIRED",
          `Your plan covers ${subscription.wardLimit} ward${subscription.wardLimit === 1 ? "" : "s"}. Upgrade to add more.`,
        );
      }

      return tx.ward.create({
        data: { organizationId, number: input.number, name: input.name },
      });
    });
  },

  async update(id: string, organizationId: string, input: { number?: string; name?: string }) {
    const ward = await prisma.ward.findFirst({ where: { id, organizationId, deletedAt: null } });
    if (!ward) throw ApiError.notFound("We could not find that ward.");
    return prisma.ward.update({ where: { id }, data: input });
  },

  async listMohallas(wardId: string, scope: Scope) {
    const ward = await prisma.ward.findFirst({
      where: {
        id: wardId,
        organizationId: scope.organizationId,
        deletedAt: null,
        ...(scope.wardIds.length ? { id: { in: scope.wardIds } } : {}),
      },
    });
    if (!ward) throw ApiError.notFound("We could not find that ward.");

    return prisma.mohalla.findMany({
      where: { wardId, deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, voterCount: true },
    });
  },

  async createMohalla(wardId: string, organizationId: string, name: string) {
    const ward = await prisma.ward.findFirst({ where: { id: wardId, organizationId, deletedAt: null } });
    if (!ward) throw ApiError.notFound("We could not find that ward.");
    return prisma.mohalla.create({ data: { organizationId, wardId, name } });
  },
};
