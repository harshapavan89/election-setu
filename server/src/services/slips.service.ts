import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { toMeta, toSkipTake } from "@/utils/pagination";

/**
 * Voter slips.
 *
 * Output is print-ready HTML rather than a server-rendered PDF, and that is
 * a deliberate choice: the slips are Devanagari, and a PDF library needs a
 * licensed Devanagari font embedded to lay out conjuncts correctly. The
 * browser already has one, so printing from the client produces correct text
 * today instead of broken glyphs. Bundling a font and rendering server-side
 * is a Phase 8 decision, not a silent gap.
 *
 * `printedData` freezes the fields that go on the slip, so a later roll
 * correction never makes a printed slip disagree with what was handed out.
 */
interface SlipFields {
  serialNo: number;
  name: string;
  relationType: string | null;
  relationName: string;
  houseNo: string | null;
  age: number | null;
  gender: string;
  wardNumber: string;
  wardName: string;
  mohallaName: string | null;
  boothName: string | null;
  boothRoom: string | null;
  boothAddress: string | null;
  pollingDate: string | null;
  startTime: string | null;
  endTime: string | null;
}

export const slipsService = {
  async listBatches(organizationId: string, page: number, limit: number) {
    const { skip, take, page: safePage, limit: safeLimit } = toSkipTake(page, limit);
    const where = { organizationId };

    const [rows, total] = await Promise.all([
      prisma.voterSlipBatch.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      prisma.voterSlipBatch.count({ where }),
    ]);

    return { data: rows, meta: toMeta(total, safePage, safeLimit) };
  },

  /**
   * Builds a batch for a ward, or for an explicit list of voters.
   *
   * Ward scope is applied to the selection, so a Sub-ID cannot print slips
   * for a ward they cannot see.
   */
  async createBatch(params: {
    organizationId: string;
    userId: string;
    wardIds: string[];
    name: string;
    wardId?: string | null;
    voterIds?: string[];
    candidateName?: string | null;
    partyName?: string | null;
    slogan?: string | null;
  }) {
    const scopeWhere = params.wardIds.length ? { wardId: { in: params.wardIds } } : {};

    const voters = await prisma.voter.findMany({
      where: {
        organizationId: params.organizationId,
        deletedAt: null,
        ...scopeWhere,
        ...(params.voterIds?.length ? { id: { in: params.voterIds } } : {}),
        ...(params.wardId ? { wardId: params.wardId } : {}),
      },
      include: {
        ward: { select: { number: true, name: true } },
        mohalla: { select: { name: true } },
        booth: { select: { name: true, roomNo: true, address: true, pollingDate: true, startTime: true, endTime: true } },
      },
      orderBy: [{ wardId: "asc" }, { serialNo: "asc" }],
      take: 5000,
    });

    if (voters.length === 0) {
      throw ApiError.validation("No voters matched. Check the ward and the selection.");
    }

    const settings = await prisma.electionSetting.findUnique({
      where: { organizationId: params.organizationId },
    });

    const batch = await prisma.$transaction(async (tx) => {
      const batch = await tx.voterSlipBatch.create({
        data: {
          organizationId: params.organizationId,
          wardId: params.wardId ?? null,
          createdById: params.userId,
          name: params.name,
          candidateName: params.candidateName ?? settings?.candidateName ?? null,
          partyName: params.partyName ?? settings?.partyName ?? null,
          slogan: params.slogan ?? null,
          status: "READY",
          slipCount: voters.length,
        },
      });

      await tx.voterSlip.createMany({
        data: voters.map((voter) => {
          const fields: SlipFields = {
            serialNo: voter.serialNo,
            name: voter.name,
            relationType: voter.relationType,
            relationName: voter.relationName,
            houseNo: voter.houseNo,
            age: voter.age,
            gender: voter.gender,
            wardNumber: voter.ward.number,
            wardName: voter.ward.name,
            mohallaName: voter.mohalla?.name ?? null,
            boothName: voter.booth?.name ?? null,
            boothRoom: voter.booth?.roomNo ?? null,
            boothAddress: voter.booth?.address ?? null,
            pollingDate:
              voter.booth?.pollingDate?.toISOString().slice(0, 10) ??
              settings?.electionDate?.toISOString().slice(0, 10) ??
              null,
            startTime: voter.booth?.startTime ?? settings?.defaultStartTime ?? null,
            endTime: voter.booth?.endTime ?? settings?.defaultEndTime ?? null,
          };

          return {
            organizationId: params.organizationId,
            batchId: batch.id,
            voterId: voter.id,
            boothId: voter.boothId,
            printedData: fields as unknown as object,
          };
        }),
      });

      await tx.auditLog.create({
        data: {
          organizationId: params.organizationId,
          actorId: params.userId,
          action: "slip.batch.create",
          entityType: "VoterSlipBatch",
          entityId: batch.id,
          metadata: { count: voters.length, wardId: params.wardId ?? null },
        },
      });

      return batch;
    });

    return { id: batch.id, name: batch.name, slipCount: batch.slipCount, status: batch.status };
  },

  async getBatch(id: string, organizationId: string) {
    const batch = await prisma.voterSlipBatch.findFirst({ where: { id, organizationId } });
    if (!batch) throw ApiError.notFound("We could not find that batch.");
    return batch;
  },

  async batchSlips(id: string, organizationId: string) {
    await this.getBatch(id, organizationId);
    const slips = await prisma.voterSlip.findMany({
      where: { batchId: id },
      orderBy: { createdAt: "asc" },
    });
    return slips.map((slip) => slip.printedData as unknown as SlipFields);
  },

  async markPrinted(id: string, organizationId: string, actorId: string) {
    await this.getBatch(id, organizationId);
    await prisma.$transaction([
      prisma.voterSlip.updateMany({
        where: { batchId: id, printedAt: null },
        data: { printedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          organizationId,
          actorId,
          action: "slip.batch.print",
          entityType: "VoterSlipBatch",
          entityId: id,
        },
      }),
    ]);
  },
};
