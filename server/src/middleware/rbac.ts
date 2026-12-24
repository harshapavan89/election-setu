import type { NextFunction, Request, Response } from "express";
import type { RoleName } from "@prisma/client";
import { ApiError } from "@/utils/apiError";

const RANK: Record<RoleName, number> = {
  SUPER_ADMIN: 4,
  ORG_OWNER: 3,
  MANAGER: 2,
  SUB_ID: 1,
};

export function highestRole(roles: RoleName[]): RoleName {
  return roles.reduce<RoleName>((best, role) => (RANK[role] > RANK[best] ? role : best), "SUB_ID");
}

/** Coarse gate: the caller must hold one of these roles. */
export function requireRole(...roles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.ctx.userId) throw ApiError.unauthenticated();
    if (!req.ctx.roles.some((role) => roles.includes(role))) {
      throw ApiError.forbidden();
    }
    next();
  };
}

export function requireAtLeast(role: RoleName) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.ctx.userId) throw ApiError.unauthenticated();
    if (RANK[highestRole(req.ctx.roles)] < RANK[role]) throw ApiError.forbidden();
    next();
  };
}

/** Fine-grained flag, e.g. "voters.viewMobile". Owners hold everything. */
export function can(req: Request, permission: string): boolean {
  if (RANK[highestRole(req.ctx.roles)] >= RANK["ORG_OWNER"]) return true;
  return req.ctx.permissions[permission] === true;
}

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!can(req, permission)) throw ApiError.forbidden();
    next();
  };
}

/**
 * The ward filter for anyone below ORG_OWNER.
 *
 * Returned as a Prisma `where` fragment so it is spread into the query in the
 * service layer. Being a value rather than a middleware side effect means a
 * service cannot quietly run without it — the fragment has to be used.
 */
export function wardScopeWhere(req: Request): { wardId?: { in: string[] } } {
  if (RANK[highestRole(req.ctx.roles)] >= RANK["ORG_OWNER"]) return {};
  return { wardId: { in: req.ctx.wardIds } };
}
