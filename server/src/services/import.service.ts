import pdfParse from "pdf-parse";
import { searchKey } from "../utils/translit";
import { prisma } from "@/config/db";
import { logger } from "@/config/logger";
import { ApiError } from "@/utils/apiError";
import { toMeta, toSkipTake } from "@/utils/pagination";
import { storageService } from "./storage.service";
import { dedupeHash, parseVoterRoll, validateRow, type ParsedRow } from "./voterRollParser";
import type { ImportRowStatus } from "@prisma/client";

interface RowData {
  serialNo: number | null;
  name: string | null;
  relationType: string | null;
  relationName: string | null;
  houseNo: string | null;
  age: number | null;
  gender: "MALE" | "FEMALE" | "OTHER" | "UNKNOWN";
  epicNumber: string | null;
  mohallaName?: string | null;
  rawText?: string;
}

function toRowData(row: ParsedRow): RowData {
  return {
    serialNo: row.serialNo,
    name: row.name,
    relationType: row.relationType,
    relationName: row.relationName,
    houseNo: row.houseNo,
    age: row.age,
    gender: row.gender,
    epicNumber: row.epicNumber,
    rawText: row.rawText,
  };
}

/** The corrected values win where the user supplied them. */
function effective(row: { rawData: unknown; correctedData: unknown }): RowData {
  return { ...(row.rawData as RowData), ...((row.correctedData ?? {}) as Partial<RowData>) };
}

export const importService = {
  /**
   * Stage one: store the file and record the import. The roll is parsed
   * immediately but nothing is written to `voters` — the user reviews the
   * preview and commits explicitly.
   */
  async start(params: {
    organizationId: string;
    userId: string;
    wardId: string;
    buffer: Buffer;
    originalName: string;
  }) {
    const ward = await prisma.ward.findFirst({
      where: { id: params.wardId, organizationId: params.organizationId, deletedAt: null },
    });
    if (!ward) throw ApiError.notFound("We could not find that ward.");

    const stored = await storageService.put(params.organizationId, "voter_pdf", params.buffer, ".pdf");

    const file = await prisma.uploadedFile.create({
      data: {
        organizationId: params.organizationId,
        uploadedById: params.userId,
        kind: "VOTER_PDF",
        originalName: params.originalName.slice(0, 255),
        storageKey: stored.storageKey,
        mimeType: "application/pdf",
        sizeBytes: stored.sizeBytes,
        checksum: stored.checksum,
        status: "READY",
      },
    });

    const voterImport = await prisma.voterImport.create({
      data: {
        organizationId: params.organizationId,
        fileId: file.id,
        uploadedById: params.userId,
        wardNumber: ward.number,
        status: "PARSING",
        startedAt: new Date(),
      },
    });

    // Parsing is awaited rather than queued: a ward roll is a few thousand
    // rows and the user is waiting on the preview. A real queue belongs here
    // once rolls arrive in the tens of thousands.
    try {
      await this.parse(voterImport.id, params.wardId, params.organizationId, params.buffer);
    } catch (error) {
      logger.error({ err: error, importId: voterImport.id }, "roll parse failed");
      await prisma.voterImport.update({
        where: { id: voterImport.id },
        data: {
          status: "FAILED",
          errorMessage: "We could not read this PDF. It may be a scan rather than a text PDF.",
          completedAt: new Date(),
        },
      });
      throw ApiError.validation(
        "We could not read this PDF. If it is a scanned image, the text cannot be extracted.",
      );
    }

    return prisma.voterImport.findUniqueOrThrow({ where: { id: voterImport.id } });
  },

  async parse(importId: string, wardId: string, organizationId: string, buffer: Buffer) {
    const { text } = await pdfParse(buffer);
    const outcome = parseVoterRoll(text);

    if (outcome.rows.length === 0) {
      await prisma.voterImport.update({
        where: { id: importId },
        data: {
          status: "FAILED",
          errorMessage: "No voter records were found in this PDF.",
          completedAt: new Date(),
        },
      });
      throw ApiError.validation("We found no voter records in this PDF.");
    }

    if (outcome.unrecognised) {
      await prisma.voterImport.update({
        where: { id: importId },
        data: {
          status: "FAILED",
          errorMessage: "The layout of this roll is not one we can read yet.",
          completedAt: new Date(),
        },
      });
      throw ApiError.validation(
        "This roll's layout is not one we can read yet. Send it to support and we will add it.",
      );
    }

    // Duplicate detection against what is already stored, and against other
    // rows in the same file: a roll often repeats an elector across pages.
    const candidateHashes = new Map<string, number>();
    for (const row of outcome.rows) {
      if (!row.serialNo || !row.name || !row.relationName) continue;
      const hash = dedupeHash(wardId, row.serialNo, row.name, row.relationName);
      candidateHashes.set(hash, row.rowNumber);
    }

    const existing = await prisma.voter.findMany({
      where: { organizationId, dedupeHash: { in: [...candidateHashes.keys()] } },
      select: { id: true, dedupeHash: true },
    });
    const existingByHash = new Map(existing.map((voter) => [voter.dedupeHash, voter.id]));

    const seenInFile = new Set<string>();
    let valid = 0;
    let invalid = 0;
    let duplicate = 0;

    const rows = outcome.rows.map((row) => {
      const errors = validateRow(row);
      let status: ImportRowStatus = errors.length ? "INVALID" : "VALID";
      let duplicateOfVoterId: string | null = null;

      if (status === "VALID" && row.serialNo && row.name && row.relationName) {
        const hash = dedupeHash(wardId, row.serialNo, row.name, row.relationName);
        if (existingByHash.has(hash)) {
          status = "DUPLICATE";
          duplicateOfVoterId = existingByHash.get(hash) ?? null;
        } else if (seenInFile.has(hash)) {
          status = "DUPLICATE";
        } else {
          seenInFile.add(hash);
        }
      }

      if (status === "VALID") valid += 1;
      else if (status === "DUPLICATE") duplicate += 1;
      else invalid += 1;

      return {
        importId,
        rowNumber: row.rowNumber,
        rawData: toRowData(row) as object,
        status,
        errors: errors as unknown as object,
        duplicateOfVoterId,
      };
    });

    await prisma.$transaction([
      prisma.voterImportRow.createMany({ data: rows }),
      prisma.voterImport.update({
        where: { id: importId },
        data: {
          status: "AWAITING_REVIEW",
          totalRows: rows.length,
          validRows: valid,
          invalidRows: invalid,
          duplicateRows: duplicate,
        },
      }),
    ]);
  },

  async get(importId: string, organizationId: string) {
    const record = await prisma.voterImport.findFirst({
      where: { id: importId, organizationId },
      include: { file: { select: { originalName: true, sizeBytes: true } } },
    });
    if (!record) throw ApiError.notFound("We could not find that import.");
    return record;
  },

  async rows(
    importId: string,
    organizationId: string,
    filter: { status?: ImportRowStatus; page: number; limit: number },
  ) {
    await this.get(importId, organizationId);
    const { skip, take, page, limit } = toSkipTake(filter.page, filter.limit);
    const where = { importId, ...(filter.status ? { status: filter.status } : {}) };

    const [rows, total] = await Promise.all([
      prisma.voterImportRow.findMany({ where, orderBy: { rowNumber: "asc" }, skip, take }),
      prisma.voterImportRow.count({ where }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        rowNumber: row.rowNumber,
        status: row.status,
        errors: row.errors as string[],
        data: effective(row),
        duplicateOfVoterId: row.duplicateOfVoterId,
      })),
      meta: toMeta(total, page, limit),
    };
  },

  /** A correction re-runs validation, so a row cannot be forced valid. */
  async correctRow(importId: string, organizationId: string, rowId: string, patch: Partial<RowData>) {
    const record = await this.get(importId, organizationId);
    if (record.status !== "AWAITING_REVIEW") {
      throw ApiError.conflict("This import has already been committed.");
    }

    const row = await prisma.voterImportRow.findFirst({ where: { id: rowId, importId } });
    if (!row) throw ApiError.notFound("We could not find that row.");

    const corrected = { ...effective(row), ...patch };
    const errors = validateRow(corrected);

    const updated = await prisma.voterImportRow.update({
      where: { id: rowId },
      data: {
        correctedData: corrected as object,
        errors: errors as unknown as object,
        // A row the user fixed stops being INVALID, but a duplicate stays a
        // duplicate: editing the preview does not make a second copy wanted.
        status: row.status === "DUPLICATE" ? "DUPLICATE" : errors.length ? "INVALID" : "VALID",
      },
    });

    const counts = await prisma.voterImportRow.groupBy({
      by: ["status"],
      where: { importId },
      _count: { _all: true },
    });
    const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count._all]));

    await prisma.voterImport.update({
      where: { id: importId },
      data: {
        validRows: byStatus.VALID ?? 0,
        invalidRows: byStatus.INVALID ?? 0,
        duplicateRows: byStatus.DUPLICATE ?? 0,
      },
    });

    return {
      id: updated.id,
      rowNumber: updated.rowNumber,
      status: updated.status,
      errors: updated.errors as string[],
      data: corrected,
    };
  },

  /**
   * Commit. Only VALID rows are written; invalid and duplicate rows are left
   * alone and reported back by count, so the user is never told that
   * everything imported when some of it did not.
   */
  async commit(importId: string, organizationId: string, wardId: string, actorId: string) {
    const record = await this.get(importId, organizationId);
    if (record.status === "COMPLETED") throw ApiError.conflict("This import was already committed.");
    if (record.status !== "AWAITING_REVIEW") throw ApiError.conflict("This import is not ready to commit.");

    const ward = await prisma.ward.findFirst({
      where: { id: wardId, organizationId, deletedAt: null },
    });
    if (!ward) throw ApiError.notFound("We could not find that ward.");

    const validRows = await prisma.voterImportRow.findMany({
      where: { importId, status: "VALID" },
      orderBy: { rowNumber: "asc" },
    });

    if (validRows.length === 0) {
      throw ApiError.validation("There are no valid rows to import. Fix the highlighted rows first.");
    }

    const result = await prisma.$transaction(
      async (tx) => {
        let imported = 0;
        let skipped = 0;

        for (const row of validRows) {
          const data = effective(row);
          if (!data.serialNo || !data.name || !data.relationName) {
            skipped += 1;
            continue;
          }

          const hash = dedupeHash(wardId, data.serialNo, data.name, data.relationName);

          // A row that became a duplicate since the preview (two people
          // importing the same roll) is skipped, not overwritten.
          const clash = await tx.voter.findFirst({
            where: { organizationId, dedupeHash: hash },
            select: { id: true },
          });
          if (clash) {
            skipped += 1;
            await tx.voterImportRow.update({
              where: { id: row.id },
              data: { status: "DUPLICATE", duplicateOfVoterId: clash.id },
            });
            continue;
          }

          const voter = await tx.voter.create({
            data: {
              organizationId,
              wardId,
              importId,
              serialNo: data.serialNo,
              name: data.name,
              nameKey: searchKey(data.name),
              relationType: data.relationType,
              relationName: data.relationName,
              relationNameKey: searchKey(data.relationName),
              houseNo: data.houseNo,
              age: data.age,
              gender: data.gender,
              epicNumber: data.epicNumber,
              dedupeHash: hash,
            },
          });

          // Every voter gets an UNTAGGED record, so the ward counters and
          // the tag filter have a row to work with from the start.
          await tx.voterRecord.create({
            data: { organizationId, voterId: voter.id, tag: "UNTAGGED" },
          });

          await tx.voterImportRow.update({ where: { id: row.id }, data: { status: "IMPORTED" } });
          imported += 1;
        }

        await tx.ward.update({
          where: { id: wardId },
          data: {
            voterCount: { increment: imported },
            untaggedCount: { increment: imported },
          },
        });

        await tx.voterImport.update({
          where: { id: importId },
          data: { status: "COMPLETED", importedRows: imported, completedAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            organizationId,
            actorId,
            action: "import.commit",
            entityType: "VoterImport",
            entityId: importId,
            metadata: { wardId, imported, skipped, total: record.totalRows },
          },
        });

        return { imported, skipped };
      },
      { timeout: 120_000 },
    );

    const after = await this.get(importId, organizationId);

    return {
      importId,
      imported: result.imported,
      skippedDuplicates: result.skipped,
      invalid: after.invalidRows,
      total: after.totalRows,
    };
  },

  /** Discards a preview. The stored PDF goes too — it was only staged. */
  async discard(importId: string, organizationId: string) {
    const record = await this.get(importId, organizationId);
    if (record.status === "COMPLETED") {
      throw ApiError.conflict("A committed import cannot be discarded.");
    }

    const file = await prisma.uploadedFile.findUnique({ where: { id: record.fileId } });

    await prisma.$transaction([
      prisma.voterImportRow.deleteMany({ where: { importId } }),
      prisma.voterImport.update({ where: { id: importId }, data: { status: "CANCELLED" } }),
      prisma.uploadedFile.update({ where: { id: record.fileId }, data: { deletedAt: new Date() } }),
    ]);

    if (file) await storageService.remove(file.storageKey).catch(() => undefined);
  },
};
