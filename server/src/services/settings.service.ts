import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";

export const settingsService = {
  async get(organizationId: string, userId: string) {
    const [user, organization, election, subscription, booths] = await Promise.all([
      prisma.user.findFirst({
        where: { id: userId, deletedAt: null },
        select: {
          id: true,
          fullName: true,
          mobile: true,
          email: true,
          locale: true,
          biometricEnabled: true,
          notificationsEnabled: true,
        },
      }),
      prisma.organization.findFirst({
        where: { id: organizationId, deletedAt: null },
        select: { id: true, name: true, state: true, district: true, constituency: true },
      }),
      prisma.electionSetting.findUnique({ where: { organizationId } }),
      prisma.subscription.findFirst({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.electionBooth.count({ where: { organizationId, deletedAt: null } }),
    ]);

    if (!user) throw ApiError.unauthenticated();

    return { user, organization, election, subscription, boothCount: booths };
  },

  async updateProfile(
    userId: string,
    input: {
      fullName?: string;
      email?: string | null;
      locale?: string;
      biometricEnabled?: boolean;
      notificationsEnabled?: boolean;
    },
  ) {
    // The mobile number is the login identifier and is deliberately not
    // editable here: changing it would need re-verification of the new
    // number, which belongs with the auth flow, not a profile form.
    return prisma.user.update({
      where: { id: userId },
      data: input,
      select: {
        id: true,
        fullName: true,
        mobile: true,
        email: true,
        locale: true,
        biometricEnabled: true,
        notificationsEnabled: true,
      },
    });
  },

  async updateElection(
    organizationId: string,
    input: {
      electionName?: string | null;
      electionLevel?: string | null;
      electionDate?: Date | null;
      resultDate?: Date | null;
      defaultStartTime?: string | null;
      defaultEndTime?: string | null;
      candidateName?: string | null;
      partyName?: string | null;
    },
  ) {
    return prisma.electionSetting.upsert({
      where: { organizationId },
      create: { organizationId, ...input },
      update: input,
    });
  },

  async listBooths(organizationId: string, wardIds: string[]) {
    return prisma.electionBooth.findMany({
      where: {
        organizationId,
        deletedAt: null,
        ...(wardIds.length ? { wardId: { in: wardIds } } : {}),
      },
      orderBy: [{ wardId: "asc" }, { number: "asc" }],
      include: { ward: { select: { id: true, number: true, name: true } } },
    });
  },

  async createBooth(
    organizationId: string,
    input: {
      wardId: string;
      number?: string | null;
      name: string;
      roomNo?: string | null;
      address?: string | null;
      pollingDate?: Date | null;
      startTime?: string | null;
      endTime?: string | null;
    },
  ) {
    const ward = await prisma.ward.findFirst({
      where: { id: input.wardId, organizationId, deletedAt: null },
    });
    if (!ward) throw ApiError.notFound("We could not find that ward.");
    return prisma.electionBooth.create({ data: { organizationId, ...input } });
  },

  async updateBooth(organizationId: string, id: string, input: Record<string, unknown>) {
    const booth = await prisma.electionBooth.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!booth) throw ApiError.notFound("We could not find that booth.");
    return prisma.electionBooth.update({ where: { id }, data: input });
  },

  async deleteBooth(organizationId: string, id: string) {
    const booth = await prisma.electionBooth.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!booth) throw ApiError.notFound("We could not find that booth.");
    await prisma.electionBooth.update({ where: { id }, data: { deletedAt: new Date() } });
  },

  async listNotifications(userId: string) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  },

  async markNotificationsRead(userId: string, ids?: string[]) {
    await prisma.notification.updateMany({
      where: { userId, readAt: null, ...(ids?.length ? { id: { in: ids } } : {}) },
      data: { readAt: new Date() },
    });
  },
};
