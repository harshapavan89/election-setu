import type { Request, Response } from "express";
import { votersService, type VoterListQuery } from "@/services/voters.service";
import { wardsService } from "@/services/wards.service";
import { can } from "@/middleware/rbac";
import { created, noContent, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";

function param(req: Request, key: string): string {
  return String(req.params[key]);
}

function scope(req: Request) {
  return {
    organizationId: req.ctx.organizationId!,
    wardIds: req.ctx.wardIds,
    canViewMobile: can(req, "voters.viewMobile"),
  };
}

export const votersController = {
  async list(req: Request, res: Response) {
    const query = req.query as unknown as VoterListQuery;
    const result = await votersService.list(query, scope(req));

    // A search over personal records is itself worth recording. The terms go
    // in, the results do not.
    await recordAudit(req, {
      action: "voter.search",
      metadata: {
        q: query.q ?? null,
        father: query.father ?? null,
        wardId: query.wardId ?? null,
        tag: query.tag ?? null,
        resultCount: result.meta.total,
      },
    });

    return ok(res, result.data, result.meta);
  },

  async get(req: Request, res: Response) {
    const voter = await votersService.get(param(req, "id"), scope(req));
    await recordAudit(req, { action: "voter.view", entityType: "Voter", entityId: param(req, "id") });
    return ok(res, voter);
  },

  async setTag(req: Request, res: Response) {
    const result = await votersService.setTag(
      param(req, "id"),
      (req.body as { tag: "GREEN" | "RED" | "YELLOW" | "UNTAGGED" }).tag,
      scope(req),
      req.ctx.userId!,
      { ip: req.ip ?? null, userAgent: req.headers["user-agent"]?.slice(0, 255) ?? null },
    );
    return ok(res, result);
  },

  async setNote(req: Request, res: Response) {
    const result = await votersService.setNote(
      param(req, "id"),
      (req.body as { note: string }).note,
      scope(req),
      req.ctx.userId!,
    );
    await recordAudit(req, { action: "voter.note.update", entityType: "Voter", entityId: param(req, "id") });
    return ok(res, result);
  },

  async remove(req: Request, res: Response) {
    await votersService.softDelete(param(req, "id"), req.ctx.organizationId!);
    await recordAudit(req, { action: "voter.delete", entityType: "Voter", entityId: param(req, "id") });
    return noContent(res);
  },
};

export const wardsController = {
  async list(req: Request, res: Response) {
    return ok(res, await wardsService.list({
      organizationId: req.ctx.organizationId!,
      wardIds: req.ctx.wardIds,
    }));
  },

  async create(req: Request, res: Response) {
    const ward = await wardsService.create(req.ctx.organizationId!, req.body);
    await recordAudit(req, { action: "ward.create", entityType: "Ward", entityId: ward.id });
    return created(res, ward);
  },

  async update(req: Request, res: Response) {
    const ward = await wardsService.update(param(req, "id"), req.ctx.organizationId!, req.body);
    await recordAudit(req, { action: "ward.update", entityType: "Ward", entityId: ward.id });
    return ok(res, ward);
  },

  async listMohallas(req: Request, res: Response) {
    return ok(res, await wardsService.listMohallas(param(req, "id"), {
      organizationId: req.ctx.organizationId!,
      wardIds: req.ctx.wardIds,
    }));
  },

  async createMohalla(req: Request, res: Response) {
    const mohalla = await wardsService.createMohalla(
      param(req, "id"),
      req.ctx.organizationId!,
      (req.body as { name: string }).name,
    );
    await recordAudit(req, { action: "mohalla.create", entityType: "Mohalla", entityId: mohalla.id });
    return created(res, mohalla);
  },
};
