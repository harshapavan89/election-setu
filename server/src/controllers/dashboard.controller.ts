import type { Request, Response } from "express";
import { dashboardService } from "@/services/dashboard.service";
import { ok } from "@/utils/response";

function scope(req: Request) {
  return { organizationId: req.ctx.organizationId!, wardIds: req.ctx.wardIds };
}

export const dashboardController = {
  async summary(req: Request, res: Response) {
    return ok(res, await dashboardService.summary(scope(req)));
  },

  async wards(req: Request, res: Response) {
    return ok(res, await dashboardService.wards(scope(req)));
  },
};
