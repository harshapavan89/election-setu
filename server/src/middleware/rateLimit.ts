import rateLimit, { type Options } from "express-rate-limit";
import type { Request } from "express";
import { ApiError } from "@/utils/apiError";

function build(windowMs: number, max: number, extra: Partial<Options> = {}) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: () => {
      throw new ApiError("RATE_LIMITED", "Too many attempts. Please wait a moment and try again.");
    },
    ...extra,
  });
}

/** Login is limited per IP and per mobile, so one does not mask the other. */
export const loginLimiter = build(15 * 60_000, 5, {
  keyGenerator: (req: Request) => `${req.ip}:${String((req.body as { mobile?: string })?.mobile ?? "")}`,
});

export const refreshLimiter = build(15 * 60_000, 30);
export const searchLimiter = build(60_000, 20);
export const importLimiter = build(60 * 60_000, 10);
export const posterLimiter = build(60 * 60_000, 20);
export const messageLimiter = build(60_000, 60);
export const defaultLimiter = build(60_000, 100);
