import { Router } from "express";
import { teamService } from "@/services/team.service";
import { validate } from "@/middleware/validate";
import { requireAtLeast } from "@/middleware/rbac";
import { created, noContent, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { uuidParam } from "@/validators/common";
import {
  managerCreateSchema,
  managerUpdateSchema,
  subIdCreateSchema,
  subIdUpdateSchema,
} from "@/validators/team.validator";

export const teamRoutes = Router();

// Everything here changes who can reach voter records, so it is a manager's
// job at least — and creating managers is the owner's alone.
teamRoutes.use(requireAtLeast("MANAGER"));

teamRoutes.get("/sub-ids", async (req, res) => {
  return ok(res, await teamService.listSubIds({ organizationId: req.ctx.organizationId! }));
});

teamRoutes.post("/sub-ids", validate({ body: subIdCreateSchema }), async (req, res) => {
  const member = await teamService.createSubId(
    { organizationId: req.ctx.organizationId! },
    req.ctx.userId!,
    req.body,
  );
  await recordAudit(req, {
    action: "team.subId.create",
    entityType: "User",
    entityId: member.id,
    metadata: { wardIds: req.body.wardIds },
  });
  return created(res, member);
});

teamRoutes.put(
  "/sub-ids/:id",
  validate({ params: uuidParam(), body: subIdUpdateSchema }),
  async (req, res) => {
    const result = await teamService.updateMember(
      { organizationId: req.ctx.organizationId! },
      String(req.params.id),
      req.body,
      "SUB_ID",
      req.ctx.userId!,
    );
    await recordAudit(req, {
      action: "team.subId.update",
      entityType: "User",
      entityId: result.id,
      metadata: { changed: Object.keys(req.body) },
    });
    return ok(res, result);
  },
);

teamRoutes.delete("/sub-ids/:id", validate({ params: uuidParam() }), async (req, res) => {
  await teamService.revokeMember({ organizationId: req.ctx.organizationId! }, String(req.params.id));
  await recordAudit(req, {
    action: "team.subId.revoke",
    entityType: "User",
    entityId: String(req.params.id),
  });
  return noContent(res);
});

teamRoutes.post("/members/:id/mpin", validate({ params: uuidParam() }), async (req, res) => {
  const result = await teamService.resetMpin(
    { organizationId: req.ctx.organizationId! },
    String(req.params.id),
  );
  await recordAudit(req, {
    action: "team.mpin.reset",
    entityType: "User",
    entityId: String(req.params.id),
  });
  // Reported honestly: with no SMS provider configured, nothing was sent.
  return ok(res, result);
});

teamRoutes.get("/managers", async (req, res) => {
  return ok(res, await teamService.listManagers({ organizationId: req.ctx.organizationId! }));
});

teamRoutes.post(
  "/managers",
  requireAtLeast("ORG_OWNER"),
  validate({ body: managerCreateSchema }),
  async (req, res) => {
    const manager = await teamService.createManager(
      { organizationId: req.ctx.organizationId! },
      req.ctx.userId!,
      req.body,
    );
    await recordAudit(req, {
      action: "team.manager.create",
      entityType: "User",
      entityId: manager.id,
      metadata: { wardIds: req.body.wardIds },
    });
    return created(res, manager);
  },
);

teamRoutes.put(
  "/managers/:id",
  requireAtLeast("ORG_OWNER"),
  validate({ params: uuidParam(), body: managerUpdateSchema }),
  async (req, res) => {
    const result = await teamService.updateManager(
      { organizationId: req.ctx.organizationId! },
      String(req.params.id),
      req.body,
      req.ctx.userId!,
    );
    await recordAudit(req, { action: "team.manager.update", entityType: "User", entityId: result.id });
    return ok(res, result);
  },
);

teamRoutes.delete(
  "/managers/:id",
  requireAtLeast("ORG_OWNER"),
  validate({ params: uuidParam() }),
  async (req, res) => {
    await teamService.revokeMember({ organizationId: req.ctx.organizationId! }, String(req.params.id));
    await recordAudit(req, {
      action: "team.manager.revoke",
      entityType: "User",
      entityId: String(req.params.id),
    });
    return noContent(res);
  },
);
