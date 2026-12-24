import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import type { RoleName } from "@prisma/client";

export interface AccessTokenClaims {
  sub: string;
  organizationId: string | null;
  roles: RoleName[];
  /** Ward ids this user is scoped to; empty means the whole organization. */
  wardIds: string[];
  permissions: Record<string, boolean>;
}

export function signAccessToken(claims: AccessTokenClaims): string {
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL as jwt.SignOptions["expiresIn"],
    issuer: "electionsetu",
  });
}

export class TokenExpiredError extends Error {}
export class TokenInvalidError extends Error {}

export function verifyAccessToken(token: string): AccessTokenClaims {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: "electionsetu" }) as AccessTokenClaims;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) throw new TokenExpiredError();
    throw new TokenInvalidError();
  }
}

export function refreshExpiryDate(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}

export const REFRESH_COOKIE = "es_refresh";

export const refreshCookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
  path: "/api/auth",
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
};
