import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ApiError } from "@/utils/apiError";
import { logger } from "@/config/logger";
import { env } from "@/config/env";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "That endpoint does not exist.",
      requestId: req.ctx?.requestId,
    },
  });
}

/** Turns a Prisma failure into a safe, useful message. */
function fromPrisma(error: Prisma.PrismaClientKnownRequestError): ApiError {
  switch (error.code) {
    case "P2002": {
      const target = (error.meta?.target as string[] | undefined)?.join(", ") ?? "value";
      return ApiError.conflict(`That ${target} is already in use.`);
    }
    case "P2003":
      return ApiError.validation("A referenced record does not exist.");
    case "P2025":
      return ApiError.notFound();
    default:
      return new ApiError("INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
}

// Express needs all four parameters to recognise this as an error handler.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let error: ApiError;

  if (err instanceof ApiError) {
    error = err;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = fromPrisma(err);
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    error = ApiError.validation("The request did not match what this endpoint expects.");
  } else if (err instanceof SyntaxError && "body" in err) {
    error = ApiError.validation("The request body is not valid JSON.");
  } else {
    error = new ApiError("INTERNAL_ERROR", "Something went wrong. Please try again.");
  }

  const payload = {
    err,
    requestId: req.ctx?.requestId,
    userId: req.ctx?.userId,
    organizationId: req.ctx?.organizationId,
    path: req.originalUrl,
    method: req.method,
  };

  // 5xx is ours; 4xx is the caller's. Only the first deserves an error log.
  if (error.status >= 500) logger.error(payload, error.message);
  else logger.debug(payload, error.message);

  res.status(error.status).json({
    success: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error.fields ? { fields: error.fields } : {}),
      ...(error.meta ?? {}),
      requestId: req.ctx?.requestId,
      // The stack goes to the client only in development, never in production.
      ...(env.isDevelopment && error.status >= 500 && err instanceof Error
        ? { debug: err.message }
        : {}),
    },
  });
}
