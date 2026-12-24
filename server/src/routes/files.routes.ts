import { Router } from "express";
import { z } from "zod";
import { prisma } from "@/config/db";
import { storageService } from "@/services/storage.service";
import { validate } from "@/middleware/validate";
import { authenticate, requireOrganization } from "@/middleware/auth";
import { requireFileType, uploadImage } from "@/middleware/upload";
import { created, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { ApiError } from "@/utils/apiError";
import { uuidParam } from "@/validators/common";

export const filesRoutes = Router();

const uploadSchema = z.object({
  kind: z.enum(["POSTER_SOURCE", "AVATAR", "CONSENT_EVIDENCE"]),
});

filesRoutes.post(
  "/",
  authenticate,
  requireOrganization,
  uploadImage,
  requireFileType("image/png", "image/jpeg", "image/webp"),
  async (req, res) => {
    const { kind } = uploadSchema.parse(req.body);
    if (!req.file) throw ApiError.validation("Please choose an image.");

    const extension = req.file.mimetype === "image/png" ? ".png" : req.file.mimetype === "image/webp" ? ".webp" : ".jpg";
    const stored = await storageService.put(
      req.ctx.organizationId!,
      kind,
      req.file.buffer,
      extension,
    );

    const file = await prisma.uploadedFile.create({
      data: {
        organizationId: req.ctx.organizationId!,
        uploadedById: req.ctx.userId!,
        kind,
        originalName: req.file.originalname.slice(0, 255),
        storageKey: stored.storageKey,
        mimeType: req.file.mimetype,
        sizeBytes: stored.sizeBytes,
        checksum: stored.checksum,
        status: "READY",
      },
    });

    await recordAudit(req, { action: "file.upload", entityType: "UploadedFile", entityId: file.id });

    return created(res, {
      id: file.id,
      kind: file.kind,
      sizeBytes: file.sizeBytes,
      ...storageService.sign(file.id),
    });
  },
);

/** Issues a short-lived signed link after checking the caller owns the file. */
filesRoutes.get(
  "/:id/link",
  authenticate,
  requireOrganization,
  validate({ params: uuidParam() }),
  async (req, res) => {
    const file = await prisma.uploadedFile.findFirst({
      where: { id: String(req.params.id), organizationId: req.ctx.organizationId!, deletedAt: null },
    });
    if (!file) throw ApiError.notFound("We could not find that file.");
    return ok(res, storageService.sign(file.id));
  },
);

/**
 * The download itself. Authorized by the signature rather than a bearer
 * token, so an <img> or a download attribute works — but the signature is
 * scoped to one file id and expires in five minutes, and it is only ever
 * issued to a caller who passed the ownership check above.
 */
filesRoutes.get(
  "/:id/download",
  validate({
    params: uuidParam(),
    query: z.object({ expires: z.coerce.number().int(), signature: z.string().length(64) }),
  }),
  async (req, res) => {
    const id = String(req.params.id);
    const { expires, signature } = req.query as unknown as { expires: number; signature: string };

    if (!storageService.verifySignature(id, expires, signature)) {
      throw ApiError.forbidden("This link has expired. Open the file again.");
    }

    const file = await prisma.uploadedFile.findFirst({ where: { id, deletedAt: null } });
    if (!file) throw ApiError.notFound("We could not find that file.");

    const buffer = await storageService.read(file.storageKey);

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(buffer.byteLength));
    // Never inline: an uploaded file must not be able to run as a document
    // in the app's own origin.
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.originalName)}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(buffer);
  },
);
