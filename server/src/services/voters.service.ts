import { Prisma, type VoterTag } from "@prisma/client";
import { searchKey } from "../utils/translit";
import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { toMeta, toSkipTake } from "@/utils/pagination";

export interface VoterListQuery {
  q?: string;
  father?: string;
  wardId?: string;
  mohallaId?: string;
  tag?: VoterTag;
  gender?: "MALE" | "FEMALE" | "OTHER" | "UNKNOWN";
  ageMin?: number;
  ageMax?: number;
  page: number;
  limit: number;
}

interface Scope {
  organizationId: string;
  /** Empty means every ward. */
  wardIds: string[];
  canViewMobile: boolean;
}

const include = {
  ward: { select: { id: true, number: true, name: true } },
  mohalla: { select: { id: true, name: true } },
  record: { select: { tag: true, mobile: true, note: true } },
} satisfies Prisma.VoterInclude;

type VoterRow = Prisma.VoterGetPayload<{ include: typeof include }>;

/**
 * `mobile` is omitted from the object entirely when the caller may not see
 * it. Returning null would still tell them one exists; leaving the key out
 * says nothing either way.
 */
function present(voter: VoterRow, canViewMobile: boolean) {
  const base = {
    id: voter.id,
    serialNo: voter.serialNo,
    name: voter.name,
    relationType: voter.relationType,
    relationName: voter.relationName,
    age: voter.age,
    gender: voter.gender,
    houseNo: voter.houseNo,
    ward: voter.ward,
    mohalla: voter.mohalla,
    tag: voter.record?.tag ?? "UNTAGGED",
    note: voter.record?.note ?? null,
  };
  return canViewMobile ? { ...base, mobile: voter.record?.mobile ?? null } : base;
}

function buildWhere(query: VoterListQuery, scope: Scope): Prisma.VoterWhereInput {
  const where: Prisma.VoterWhereInput = {
    organizationId: scope.organizationId,
    deletedAt: null,
  };

  // Ward scope is applied before the caller's own ward filter, and wins: a
  // Sub-ID asking for a ward outside their assignment gets an empty page,
  // not a 403, because a 403 would confirm the ward exists.
  if (scope.wardIds.length) {
    where.wardId = query.wardId && scope.wardIds.includes(query.wardId)
      ? query.wardId
      : { in: scope.wardIds };
  } else if (query.wardId) {
    where.wardId = query.wardId;
  }

  if (query.mohallaId) where.mohallaId = query.mohallaId;
  if (query.gender) where.gender = query.gender;
  // Match on the stored search key, so a Latin query finds a Devanagari or
  // Telugu name. The raw column is still tried, so typing in the roll's own
  // script keeps working and a serial number typed in the name box is found.
  if (query.q) {
    const key = searchKey(query.q);
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      ...(key ? [{ nameKey: { contains: key } }] : []),
      ...(/^\d+$/.test(query.q.trim()) ? [{ serialNo: Number(query.q.trim()) }] : []),
    ];
  }
  if (query.father) {
    const key = searchKey(query.father);
    where.AND = [
      ...((where.AND as unknown[]) ?? []),
      {
        OR: [
          { relationName: { contains: query.father, mode: "insensitive" } },
          ...(key ? [{ relationNameKey: { contains: key } }] : []),
        ],
      },
    ];
  }
  if (query.ageMin || query.ageMax) {
    where.age = {
      ...(query.ageMin ? { gte: query.ageMin } : {}),
      ...(query.ageMax ? { lte: query.ageMax } : {}),
    };
  }
  if (query.tag) where.record = { tag: query.tag, deletedAt: null };

  return where;
}

export const votersService = {
  async list(query: VoterListQuery, scope: Scope) {
    const { skip, take, page, limit } = toSkipTake(query.page, query.limit);
    const where = buildWhere(query, scope);

    const [rows, total] = await Promise.all([
      prisma.voter.findMany({
        where,
        include,
        orderBy: [{ wardId: "asc" }, { serialNo: "asc" }],
        skip,
        take,
      }),
      prisma.voter.count({ where }),
    ]);

    return {
      data: rows.map((row) => present(row, scope.canViewMobile)),
      meta: toMeta(total, page, limit),
    };
  },

  async get(id: string, scope: Scope) {
    const voter = await prisma.voter.findFirst({
      where: {
        id,
        organizationId: scope.organizationId,
        deletedAt: null,
        ...(scope.wardIds.length ? { wardId: { in: scope.wardIds } } : {}),
      },
      include,
    });

    if (!voter) throw ApiError.notFound("We could not find that voter.");
    return present(voter, scope.canViewMobile);
  },

  /**
   * One transaction: write the tag, move the ward counters, write the audit
   * row. If any part fails the counters cannot drift, because none of it
   * lands.
   */
  async setTag(id: string, tag: VoterTag, scope: Scope, actorId: string, auditMeta: {
    ip: string | null;
    userAgent: string | null;
  }) {
    const voter = await prisma.voter.findFirst({
      where: {
        id,
        organizationId: scope.organizationId,
        deletedAt: null,
        ...(scope.wardIds.length ? { wardId: { in: scope.wardIds } } : {}),
      },
      include: { record: true },
    });

    if (!voter) throw ApiError.notFound("We could not find that voter.");

    const previous = voter.record?.tag ?? "UNTAGGED";
    if (previous === tag) {
      return { id: voter.id, tag, taggedAt: voter.record?.taggedAt ?? null, changed: false };
    }

    const columnFor: Record<VoterTag, "greenCount" | "redCount" | "yellowCount" | "untaggedCount"> = {
      GREEN: "greenCount",
      RED: "redCount",
      YELLOW: "yellowCount",
      UNTAGGED: "untaggedCount",
    };

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.voterRecord.upsert({
        where: { voterId: voter.id },
        create: {
          organizationId: scope.organizationId,
          voterId: voter.id,
          tag,
          taggedById: actorId,
          taggedAt: new Date(),
        },
        update: { tag, taggedById: actorId, taggedAt: new Date() },
      });

      await tx.ward.update({
        where: { id: voter.wardId },
        data: {
          [columnFor[previous]]: { decrement: 1 },
          [columnFor[tag]]: { increment: 1 },
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: scope.organizationId,
          actorId,
          action: "voter.tag.update",
          entityType: "Voter",
          entityId: voter.id,
          metadata: { before: previous, after: tag },
          ipAddress: auditMeta.ip,
          userAgent: auditMeta.userAgent,
        },
      });

      return record;
    });

    return { id: voter.id, tag: updated.tag, taggedAt: updated.taggedAt, changed: true };
  },

  async setNote(id: string, note: string, scope: Scope, actorId: string) {
    const voter = await prisma.voter.findFirst({
      where: {
        id,
        organizationId: scope.organizationId,
        deletedAt: null,
        ...(scope.wardIds.length ? { wardId: { in: scope.wardIds } } : {}),
      },
    });

    if (!voter) throw ApiError.notFound("We could not find that voter.");

    const record = await prisma.voterRecord.upsert({
      where: { voterId: voter.id },
      create: { organizationId: scope.organizationId, voterId: voter.id, note },
      update: { note },
    });

    return { id: voter.id, note: record.note, taggedById: actorId };
  },

  async softDelete(id: string, organizationId: string) {
    const voter = await prisma.voter.findFirst({ where: { id, organizationId, deletedAt: null } });
    if (!voter) throw ApiError.notFound("We could not find that voter.");

    await prisma.$transaction([
      prisma.voter.update({ where: { id }, data: { deletedAt: new Date() } }),
      prisma.voterRecord.updateMany({ where: { voterId: id }, data: { deletedAt: new Date() } }),
    ]);
  },
};
