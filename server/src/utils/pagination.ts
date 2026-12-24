import type { ApiMeta } from "./response";

export const MAX_LIMIT = 100;

export function toSkipTake(page = 1, limit = 20) {
  const safeLimit = Math.min(Math.max(limit, 1), MAX_LIMIT);
  const safePage = Math.max(page, 1);
  return { skip: (safePage - 1) * safeLimit, take: safeLimit, page: safePage, limit: safeLimit };
}

export function toMeta(total: number, page: number, limit: number): ApiMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
