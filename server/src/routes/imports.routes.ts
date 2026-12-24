import { Router } from "express";
import { z } from "zod";
import { importService } from "@/services/import.service";
import { validate } from "@/middleware/validate";
import { requireAtLeast } from "@/middleware/rbac";
import { importLimiter } from "@/middleware/rateLimit";
import { requireFileType, uploadPdf } from "@/middleware/upload";
import { accepted, noContent, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { ApiError } from "@/utils/apiError";
import { uuidParam } from "@/validators/common";

export const importsRoutes = Router();

// Importing a roll adds personal records in bulk. Managers and above only.
importsRoutes.use(requireAtLeast("MANAGER"));

const startSchema = z.object({ wardId: z.string().uuid() });

importsRoutes.post("/", importLimiter, uploadPdf, requireFileType("application/pdf"), async (req, res) => {
  const { wardId } = startSchema.parse(req.body);
  if (!req.file) throw ApiError.validation("Please choose a PDF.");

  const record = await importService.start({
    organizationId: req.ctx.organizationId!,
    userId: req.ctx.userId!,
    wardId,
    buffer: req.file.buffer,
    originalName: req.file.originalname,
  });

  await recordAudit(req, {
    action: "import.upload",
    entityType: "VoterImport",
    entityId: record.id,
    metadata: { wardId, sizeBytes: req.file.size, rows: record.totalRows },
  });

  return accepted(res, {
    id: record.id,
    status: record.status,
    totalRows: record.totalRows,
    validRows: record.validRows,
    invalidRows: record.invalidRows,
    duplicateRows: record.duplicateRows,
  });
});

importsRoutes.get("/:id", validate({ params: uuidParam() }), async (req, res) => {
  const record = await importService.get(String(req.params.id), req.ctx.organizationId!);
  return ok(res, record);
});

const rowsQuery = z.object({
  status: z.enum(["VALID", "INVALID", "DUPLICATE", "IMPORTED"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
});

importsRoutes.get(
  "/:id/rows",
  validate({ params: uuidParam(), query: rowsQuery }),
  async (req, res) => {
    const result = await importService.rows(
      String(req.params.id),
      req.ctx.organizationId!,
      req.query as unknown as z.infer<typeof rowsQuery>,
    );
    return ok(res, result.data, result.meta);
  },
);

const correctionSchema = z.object({
  serialNo: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(2).max(160).nullable().optional(),
  relationType: z.string().trim().max(20).nullable().optional(),
  relationName: z.string().trim().min(2).max(160).nullable().optional(),
  houseNo: z.string().trim().max(40).nullable().optional(),
  age: z.number().int().min(18).max(120).nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "UNKNOWN"]).optional(),
  epicNumber: z.string().trim().max(24).nullable().optional(),
});

importsRoutes.patch(
  "/:id/rows/:rowId",
  validate({
    params: z.object({ id: z.string().uuid(), rowId: z.string().uuid() }),
    body: correctionSchema,
  }),
  async (req, res) => {
    const row = await importService.correctRow(
      String(req.params.id),
      req.ctx.organizationId!,
      String(req.params.rowId),
      req.body,
    );
    return ok(res, row);
  },
);

importsRoutes.post(
  "/:id/commit",
  validate({ params: uuidParam(), body: z.object({ wardId: z.string().uuid() }) }),
  async (req, res) => {
    const report = await importService.commit(
      String(req.params.id),
      req.ctx.organizationId!,
      (req.body as { wardId: string }).wardId,
      req.ctx.userId!,
    );
    return ok(res, report);
  },
);

importsRoutes.delete("/:id", validate({ params: uuidParam() }), async (req, res) => {
  await importService.discard(String(req.params.id), req.ctx.organizationId!);
  await recordAudit(req, {
    action: "import.discard",
    entityType: "VoterImport",
    entityId: String(req.params.id),
  });
  return noContent(res);
});
