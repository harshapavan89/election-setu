import type { NextFunction, Request, Response } from "express";
import { ApiError } from "@/utils/apiError";
import { TokenExpiredError, verifyAccessToken } from "@/utils/tokens";

/**
 * Reads the bearer token and puts the caller's identity on `req.ctx`.
 *
 * Nothing downstream may take `organizationId`, roles or ward scope from the
 * request body or query. Those come from the verified token only, which is
 * what makes a cross-tenant read structurally impossible rather than merely
 * unlikely.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    throw ApiError.unauthenticated();
  }

  try {
    const claims = verifyAccessToken(header.slice(7));
    req.ctx.userId = claims.sub;
    req.ctx.organizationId = claims.organizationId;
    req.ctx.roles = claims.roles;
    req.ctx.wardIds = claims.wardIds ?? [];
    req.ctx.permissions = claims.permissions ?? {};
    next();
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      // A distinct code, so the client knows to refresh rather than sign out.
      throw new ApiError("TOKEN_EXPIRED", "Your session expired. Signing you back in.");
    }
    throw ApiError.unauthenticated();
  }
}

/** Resolves the tenant. Only SUPER_ADMIN may act without one. */
export function requireOrganization(req: Request, _res: Response, next: NextFunction) {
  if (!req.ctx.organizationId) {
    throw ApiError.forbidden("This account is not attached to a campaign.");
  }
  next();
}
