/**
 * The single place the browser talks to the Express API.
 *
 * Phase 3 ships with USE_MOCKS on, so every service in this folder returns
 * fixture data and no network call is made. Phase 6 flips the flag; the
 * service signatures do not change, so no component is edited.
 */

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== "false";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public fields?: Record<string, string>,
    public requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * The access token lives in memory only. localStorage is readable by any
 * injected script; the refresh token is an HttpOnly cookie the browser sends
 * on its own.
 */
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

let refreshing: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return false;
      const json = (await res.json()) as { data?: { accessToken?: string } };
      if (!json.data?.accessToken) return false;
      setAccessToken(json.data.accessToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

export async function request<T>(
  path: string,
  { body, query, headers, ...init }: RequestOptions = {},
  isRetry = false,
): Promise<{ data: T; meta?: ApiMeta }> {
  const res = await fetch(buildUrl(path, query), {
    ...init,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let json: {
    success?: boolean;
    data?: T;
    meta?: ApiMeta;
    error?: { code: string; message: string; fields?: Record<string, string>; requestId?: string };
  };

  try {
    json = (await res.json()) as typeof json;
  } catch {
    throw new ApiError("INTERNAL_ERROR", "The server sent an unreadable response.", res.status);
  }

  if (!res.ok || json.success === false) {
    const error = json.error;

    // One silent refresh-and-retry, then give up and let the caller sign out.
    if (res.status === 401 && error?.code === "TOKEN_EXPIRED" && !isRetry) {
      if (await refreshAccessToken()) return request<T>(path, { body, query, headers, ...init }, true);
    }

    throw new ApiError(
      error?.code ?? "INTERNAL_ERROR",
      error?.message ?? "Something went wrong.",
      res.status,
      error?.fields,
      error?.requestId,
    );
  }

  return { data: json.data as T, meta: json.meta };
}
