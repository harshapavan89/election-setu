import { Router } from "express";
import { z } from "zod";
import { settingsService } from "@/services/settings.service";
import { validate } from "@/middleware/validate";
import { requireAtLeast } from "@/middleware/rbac";
import { created, noContent, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { uuidParam } from "@/validators/common";

export const settingsRoutes = Router();

settingsRoutes.get("/", async (req, res) => {
  return ok(res, await settingsService.get(req.ctx.organizationId!, req.ctx.userId!));
});

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().email().max(160).nullable().optional(),
  locale: z.enum(["hi", "en", "te"]).optional(),
  biometricEnabled: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
});

settingsRoutes.put("/profile", validate({ body: profileSchema }), async (req, res) => {
  const user = await settingsService.updateProfile(req.ctx.userId!, req.body);
  await recordAudit(req, {
    action: "settings.profile.update",
    entityType: "User",
    entityId: user.id,
    metadata: { changed: Object.keys(req.body) },
  });
  return ok(res, user);
});

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, like 07:00.")
  .nullable();

const electionSchema = z.object({
  electionName: z.string().trim().max(200).nullable().optional(),
  electionLevel: z.string().trim().max(80).nullable().optional(),
  electionDate: z.coerce.date().nullable().optional(),
  resultDate: z.coerce.date().nullable().optional(),
  defaultStartTime: timeSchema.optional(),
  defaultEndTime: timeSchema.optional(),
  candidateName: z.string().trim().max(160).nullable().optional(),
  partyName: z.string().trim().max(160).nullable().optional(),
});

settingsRoutes.put(
  "/election",
  requireAtLeast("ORG_OWNER"),
  validate({ body: electionSchema }),
  async (req, res) => {
    const election = await settingsService.updateElection(req.ctx.organizationId!, req.body);
    await recordAudit(req, { action: "settings.election.update", entityType: "ElectionSetting" });
    return ok(res, election);
  },
);

settingsRoutes.get("/booths", async (req, res) => {
  return ok(res, await settingsService.listBooths(req.ctx.organizationId!, req.ctx.wardIds));
});

const boothSchema = z.object({
  wardId: z.string().uuid(),
  number: z.string().trim().max(20).nullable().optional(),
  name: z.string().trim().min(2).max(200),
  roomNo: z.string().trim().max(40).nullable().optional(),
  address: z.string().trim().max(400).nullable().optional(),
  pollingDate: z.coerce.date().nullable().optional(),
  startTime: timeSchema.optional(),
  endTime: timeSchema.optional(),
});

settingsRoutes.post(
  "/booths",
  requireAtLeast("MANAGER"),
  validate({ body: boothSchema }),
  async (req, res) => {
    const booth = await settingsService.createBooth(req.ctx.organizationId!, req.body);
    await recordAudit(req, { action: "booth.create", entityType: "ElectionBooth", entityId: booth.id });
    return created(res, booth);
  },
);

settingsRoutes.put(
  "/booths/:id",
  requireAtLeast("MANAGER"),
  validate({ params: uuidParam(), body: boothSchema.partial().omit({ wardId: true }) }),
  async (req, res) => {
    const booth = await settingsService.updateBooth(
      req.ctx.organizationId!,
      String(req.params.id),
      req.body,
    );
    await recordAudit(req, { action: "booth.update", entityType: "ElectionBooth", entityId: booth.id });
    return ok(res, booth);
  },
);

settingsRoutes.delete(
  "/booths/:id",
  requireAtLeast("MANAGER"),
  validate({ params: uuidParam() }),
  async (req, res) => {
    await settingsService.deleteBooth(req.ctx.organizationId!, String(req.params.id));
    await recordAudit(req, {
      action: "booth.delete",
      entityType: "ElectionBooth",
      entityId: String(req.params.id),
    });
    return noContent(res);
  },
);

export const notificationsRoutes = Router();

notificationsRoutes.get("/", async (req, res) => {
  return ok(res, await settingsService.listNotifications(req.ctx.userId!));
});

notificationsRoutes.post(
  "/read",
  validate({ body: z.object({ ids: z.array(z.string().uuid()).optional() }) }),
  async (req, res) => {
    await settingsService.markNotificationsRead(req.ctx.userId!, (req.body as { ids?: string[] }).ids);
    return noContent(res);
  },
);
