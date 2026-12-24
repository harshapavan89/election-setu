import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

/**
 * Every request gets an id. It goes into the log line and into any error
 * body, so a user can quote one number and we can find the exact request.
 */
export function requestContext(req: Request, res: Response, next: NextFunction) {
  const requestId = crypto.randomUUID();
  req.ctx = { requestId, roles: [], wardIds: [], permissions: {} };
  res.setHeader("X-Request-Id", requestId);
  next();
}
