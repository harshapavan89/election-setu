import { Router } from "express";
import { z } from "zod";
import { peopleService } from "@/services/people.service";
import { posterService } from "@/services/poster.service";
import { slipsService } from "@/services/slips.service";
import { validate } from "@/middleware/validate";
import { requireAtLeast, requirePermission, wardScopeWhere } from "@/middleware/rbac";
import { posterLimiter } from "@/middleware/rateLimit";
import { created, noContent, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { mobileSchema, paginationQuery, uuidParam } from "@/validators/common";

export const peopleRoutes = Router();

const personCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  relation: z.enum(["SPOUSE", "PARENT", "CHILD", "SIBLING", "SUPPORTER", "OTHER"]),
  mobile: mobileSchema.nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
  linkedVoterId: z.string().uuid().nullable().optional(),
  // Consent is required by the schema, not optional in the form: a person
  // cannot be recorded without saying why and how consent was obtained.
  consent: z.object({
    purpose: z.enum(["STORE_CONTACT", "DISPLAY_ON_POSTER", "CAMPAIGN_CONTACT"]),
    method: z.string().trim().min(3, "Say how consent was obtained.").max(255),
    expiresAt: z.coerce.date().nullable().optional(),
  }),
});

peopleRoutes.get(
  "/",
  validate({ query: paginationQuery.extend({ q: z.string().trim().max(80).optional() }) }),
  async (req, res) => {
    const { page, limit, q } = req.query as unknown as { page: number; limit: number; q?: string };
    const result = await peopleService.list(req.ctx.organizationId!, page, limit, q);
    return ok(res, result.data, result.meta);
  },
);

peopleRoutes.post("/", validate({ body: personCreateSchema }), async (req, res) => {
  const person = await peopleService.create({
    organizationId: req.ctx.organizationId!,
    capturedById: req.ctx.userId!,
    ...req.body,
  });
  return created(res, person);
});

peopleRoutes.put(
  "/:id",
  validate({
    params: uuidParam(),
    body: z.object({
      fullName: z.string().trim().min(2).max(160).optional(),
      mobile: mobileSchema.nullable().optional(),
      note: z.string().trim().max(500).nullable().optional(),
    }),
  }),
  async (req, res) => {
    const person = await peopleService.update(req.ctx.organizationId!, String(req.params.id), req.body);
    await recordAudit(req, {
      action: "person.update",
      entityType: "AdditionalPerson",
      entityId: person.id,
    });
    return ok(res, person);
  },
);

peopleRoutes.post(
  "/:id/consents/:consentId/revoke",
  validate({ params: z.object({ id: z.string().uuid(), consentId: z.string().uuid() }) }),
  async (req, res) => {
    const consent = await peopleService.revokeConsent(
      req.ctx.organizationId!,
      String(req.params.id),
      String(req.params.consentId),
      req.ctx.userId!,
    );
    return ok(res, consent);
  },
);

peopleRoutes.delete("/:id", validate({ params: uuidParam() }), async (req, res) => {
  await peopleService.remove(req.ctx.organizationId!, String(req.params.id), req.ctx.userId!);
  return noContent(res);
});

export const postersRoutes = Router();

postersRoutes.get("/templates", async (_req, res) => {
  return ok(res, await posterService.listTemplates());
});

postersRoutes.get("/", validate({ query: paginationQuery }), async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const result = await posterService.list(req.ctx.organizationId!, page, limit);
  return ok(res, result.data, result.meta);
});

postersRoutes.get("/:id", validate({ params: uuidParam() }), async (req, res) => {
  return ok(res, await posterService.get(String(req.params.id), req.ctx.organizationId!));
});

const posterCreateSchema = z.object({
  templateSlug: z.string().trim().min(2).max(60),
  title: z.string().trim().max(160).optional(),
  // Free-form, but stored verbatim: nothing here is generated or embellished.
  inputs: z.record(z.union([z.string().max(2000), z.number(), z.boolean(), z.null()])),
  sourceFileId: z.string().uuid().nullable().optional(),
});

postersRoutes.post("/", posterLimiter, validate({ body: posterCreateSchema }), async (req, res) => {
  const result = await posterService.create({
    organizationId: req.ctx.organizationId!,
    userId: req.ctx.userId!,
    ...req.body,
  });

  await recordAudit(req, {
    action: "poster.create",
    entityType: "GeneratedPoster",
    entityId: result.poster.id,
    metadata: { template: req.body.templateSlug, rendered: result.rendered },
  });

  return created(res, {
    poster: result.poster,
    rendered: result.rendered,
    message: result.reason,
  });
});

postersRoutes.delete("/:id", validate({ params: uuidParam() }), async (req, res) => {
  await posterService.remove(String(req.params.id), req.ctx.organizationId!);
  await recordAudit(req, {
    action: "poster.delete",
    entityType: "GeneratedPoster",
    entityId: String(req.params.id),
  });
  return noContent(res);
});

export const slipsRoutes = Router();

// Slips print a voter's name, address and booth. That is a disclosure of
// personal data, so it needs the explicit permission, not just a login.
slipsRoutes.use(requirePermission("slips.create"));

slipsRoutes.get("/", validate({ query: paginationQuery }), async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const result = await slipsService.listBatches(req.ctx.organizationId!, page, limit);
  return ok(res, result.data, result.meta);
});

const batchSchema = z.object({
  name: z.string().trim().min(2).max(160),
  wardId: z.string().uuid().nullable().optional(),
  voterIds: z.array(z.string().uuid()).max(5000).optional(),
  candidateName: z.string().trim().max(160).nullable().optional(),
  partyName: z.string().trim().max(160).nullable().optional(),
  slogan: z.string().trim().max(200).nullable().optional(),
});

slipsRoutes.post("/", validate({ body: batchSchema }), async (req, res) => {
  const scope = wardScopeWhere(req);
  const batch = await slipsService.createBatch({
    organizationId: req.ctx.organizationId!,
    userId: req.ctx.userId!,
    wardIds: scope.wardId?.in ?? [],
    ...req.body,
  });
  return created(res, batch);
});

slipsRoutes.get("/:id", validate({ params: uuidParam() }), async (req, res) => {
  const [batch, slips] = await Promise.all([
    slipsService.getBatch(String(req.params.id), req.ctx.organizationId!),
    slipsService.batchSlips(String(req.params.id), req.ctx.organizationId!),
  ]);

  await recordAudit(req, {
    action: "slip.batch.view",
    entityType: "VoterSlipBatch",
    entityId: batch.id,
    metadata: { count: slips.length },
  });

  return ok(res, { batch, slips });
});

slipsRoutes.post("/:id/printed", validate({ params: uuidParam() }), async (req, res) => {
  await slipsService.markPrinted(String(req.params.id), req.ctx.organizationId!, req.ctx.userId!);
  return noContent(res);
});

export const studioRoutes = Router();
studioRoutes.use("/people", requireAtLeast("MANAGER"), peopleRoutes);
studioRoutes.use("/posters", postersRoutes);
studioRoutes.use("/slips", slipsRoutes);
