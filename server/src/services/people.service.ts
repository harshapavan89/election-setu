import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { toMeta, toSkipTake } from "@/utils/pagination";
import type { ConsentPurpose, PersonRelation } from "@prisma/client";

/**
 * Additional People — family and supporters a campaign records alongside the
 * roll.
 *
 * These are people who are not on the electoral roll the campaign imported,
 * so there is no public record behind them. A person is created together
 * with a consent record in one transaction: the row cannot exist without a
 * stated purpose and a stated method of obtaining consent. Revocation is a
 * timestamp on the consent, never a deletion — withdrawing consent has to
 * leave a trace that it was given and withdrawn.
 */
export const peopleService = {
  async list(organizationId: string, page: number, limit: number, search?: string) {
    const { skip, take, page: safePage, limit: safeLimit } = toSkipTake(page, limit);
    const where = {
      organizationId,
      deletedAt: null,
      ...(search ? { fullName: { contains: search, mode: "insensitive" as const } } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.additionalPerson.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: {
          consents: { orderBy: { createdAt: "desc" } },
          linkedVoter: { select: { id: true, name: true, serialNo: true } },
        },
      }),
      prisma.additionalPerson.count({ where }),
    ]);

    return {
      data: rows.map((person) => ({
        id: person.id,
        fullName: person.fullName,
        relation: person.relation,
        mobile: person.mobile,
        note: person.note,
        linkedVoter: person.linkedVoter,
        consents: person.consents.map((consent) => ({
          id: consent.id,
          purpose: consent.purpose,
          status: consent.status,
          method: consent.method,
          grantedAt: consent.grantedAt,
          revokedAt: consent.revokedAt,
          expiresAt: consent.expiresAt,
        })),
        /** True only while an un-revoked, un-expired consent exists. */
        contactable: person.consents.some(
          (consent) =>
            consent.purpose === "CAMPAIGN_CONTACT" &&
            consent.status === "GRANTED" &&
            !consent.revokedAt &&
            (!consent.expiresAt || consent.expiresAt > new Date()),
        ),
      })),
      meta: toMeta(total, safePage, safeLimit),
    };
  },

  async create(params: {
    organizationId: string;
    capturedById: string;
    fullName: string;
    relation: PersonRelation;
    mobile?: string | null;
    note?: string | null;
    linkedVoterId?: string | null;
    consent: { purpose: ConsentPurpose; method: string; expiresAt?: Date | null };
  }) {
    if (params.linkedVoterId) {
      const voter = await prisma.voter.findFirst({
        where: { id: params.linkedVoterId, organizationId: params.organizationId, deletedAt: null },
      });
      if (!voter) throw ApiError.notFound("We could not find that voter to link.");
    }

    return prisma.$transaction(async (tx) => {
      const person = await tx.additionalPerson.create({
        data: {
          organizationId: params.organizationId,
          fullName: params.fullName,
          relation: params.relation,
          mobile: params.mobile ?? null,
          note: params.note ?? null,
          linkedVoterId: params.linkedVoterId ?? null,
        },
      });

      // The consent is part of the same write. There is no code path that
      // creates a person without one.
      await tx.consentRecord.create({
        data: {
          organizationId: params.organizationId,
          additionalPersonId: person.id,
          purpose: params.consent.purpose,
          status: "GRANTED",
          method: params.consent.method,
          capturedById: params.capturedById,
          expiresAt: params.consent.expiresAt ?? null,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: params.organizationId,
          actorId: params.capturedById,
          action: "person.create",
          entityType: "AdditionalPerson",
          entityId: person.id,
          metadata: { purpose: params.consent.purpose, method: params.consent.method },
        },
      });

      return person;
    });
  },

  async update(
    organizationId: string,
    id: string,
    input: { fullName?: string; mobile?: string | null; note?: string | null },
  ) {
    const person = await prisma.additionalPerson.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!person) throw ApiError.notFound("We could not find that person.");
    return prisma.additionalPerson.update({ where: { id }, data: input });
  },

  /**
   * Revokes consent. The person's row stays, the consent is stamped revoked,
   * and `contactable` turns false everywhere at once because it is derived.
   */
  async revokeConsent(organizationId: string, personId: string, consentId: string, actorId: string) {
    const consent = await prisma.consentRecord.findFirst({
      where: { id: consentId, additionalPersonId: personId, organizationId },
    });
    if (!consent) throw ApiError.notFound("We could not find that consent record.");
    if (consent.revokedAt) return consent;

    const [updated] = await prisma.$transaction([
      prisma.consentRecord.update({
        where: { id: consentId },
        data: { status: "REVOKED", revokedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          organizationId,
          actorId,
          action: "consent.revoke",
          entityType: "ConsentRecord",
          entityId: consentId,
          metadata: { personId, purpose: consent.purpose },
        },
      }),
    ]);

    return updated;
  },

  async remove(organizationId: string, id: string, actorId: string) {
    const person = await prisma.additionalPerson.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!person) throw ApiError.notFound("We could not find that person.");

    await prisma.$transaction([
      prisma.additionalPerson.update({ where: { id }, data: { deletedAt: new Date() } }),
      prisma.consentRecord.updateMany({
        where: { additionalPersonId: id, revokedAt: null },
        data: { status: "REVOKED", revokedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          organizationId,
          actorId,
          action: "person.delete",
          entityType: "AdditionalPerson",
          entityId: id,
        },
      }),
    ]);
  },
};
