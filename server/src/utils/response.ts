import type { Response } from "express";

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** The success half of the envelope. Every handler returns through here. */
export function ok<T>(res: Response, data: T, meta?: ApiMeta, status = 200) {
  return res.status(status).json(meta ? { success: true, data, meta } : { success: true, data });
}

export function created<T>(res: Response, data: T) {
  return ok(res, data, undefined, 201);
}

export function accepted<T>(res: Response, data: T) {
  return ok(res, data, undefined, 202);
}

export function noContent(res: Response) {
  return res.status(204).send();
}
