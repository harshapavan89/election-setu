import { prisma } from "@/config/db";

function percent(part: number, total: number) {
  return total ? Math.round((part / total) * 100) : 0;
}

interface Scope {
  organizationId: string;
  /** Empty means every ward in the organization. */
  wardIds: string[];
}

function wardWhere({ organizationId, wardIds }: Scope) {
  return {
    organizationId,
    deletedAt: null,
    ...(wardIds.length ? { id: { in: wardIds } } : {}),
  };
}

export const dashboardService = {
  /**
   * Reads the counters held on `wards`, which the tag transaction keeps in
   * step. Counting 722 voter rows per card on every dashboard open is the
   * first thing that would go slow at real sizes.
   */
  async summary(scope: Scope) {
    const [wards, subscription, lastImport, organization] = await Promise.all([
      prisma.ward.findMany({
        where: wardWhere(scope),
        select: {
          voterCount: true,
          greenCount: true,
          redCount: true,
          yellowCount: true,
          untaggedCount: true,
        },
      }),
      prisma.subscription.findFirst({
        where: { organizationId: scope.organizationId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.voterImport.findFirst({
        where: { organizationId: scope.organizationId, status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        select: { completedAt: true },
      }),
      prisma.organization.findFirst({
        where: { id: scope.organizationId },
        select: { name: true },
      }),
    ]);

    const totals = wards.reduce(
      (acc, ward) => ({
        wards: acc.wards + 1,
        voters: acc.voters + ward.voterCount,
        green: acc.green + ward.greenCount,
        red: acc.red + ward.redCount,
        yellow: acc.yellow + ward.yellowCount,
        untagged: acc.untagged + ward.untaggedCount,
      }),
      { wards: 0, voters: 0, green: 0, red: 0, yellow: 0, untagged: 0 },
    );

    return {
      greeting: { name: organization?.name ?? "" },
      totals,
      subscription: subscription
        ? {
            planLabel: subscription.planLabel,
            expiresAt: subscription.expiresAt,
            status: subscription.status,
          }
        : null,
      lastImportAt: lastImport?.completedAt ?? null,
    };
  },

  async wards(scope: Scope) {
    const wards = await prisma.ward.findMany({
      where: wardWhere(scope),
      orderBy: { number: "asc" },
      include: {
        mohallas: {
          where: { deletedAt: null },
          orderBy: { name: "asc" },
          select: { id: true, name: true, voterCount: true },
        },
      },
    });

    return wards.map((ward) => {
      const counts = {
        green: ward.greenCount,
        red: ward.redCount,
        yellow: ward.yellowCount,
        untagged: ward.untaggedCount,
      };
      return {
        id: ward.id,
        number: ward.number,
        name: ward.name,
        voterCount: ward.voterCount,
        counts,
        percentages: {
          green: percent(counts.green, ward.voterCount),
          red: percent(counts.red, ward.voterCount),
          yellow: percent(counts.yellow, ward.voterCount),
          untagged: percent(counts.untagged, ward.voterCount),
        },
        mohallas: ward.mohallas,
      };
    });
  },

  /**
   * Re-derives the ward counters from the voter records.
   *
   * The counters are maintained transactionally, so this should always be a
   * no-op. It runs nightly as a check: if it ever changes a number, the
   * difference is a bug worth knowing about.
   */
  async reconcileWardCounters(organizationId: string) {
    const wards = await prisma.ward.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true },
    });

    for (const ward of wards) {
      const grouped = await prisma.voterRecord.groupBy({
        by: ["tag"],
        where: { voter: { wardId: ward.id, deletedAt: null }, deletedAt: null },
        _count: { _all: true },
      });

      const byTag = Object.fromEntries(grouped.map((row) => [row.tag, row._count._all]));
      const voterCount = grouped.reduce((sum, row) => sum + row._count._all, 0);

      await prisma.ward.update({
        where: { id: ward.id },
        data: {
          voterCount,
          greenCount: byTag.GREEN ?? 0,
          redCount: byTag.RED ?? 0,
          yellowCount: byTag.YELLOW ?? 0,
          untaggedCount: byTag.UNTAGGED ?? 0,
        },
      });
    }
  },
};
