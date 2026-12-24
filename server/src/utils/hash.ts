import argon2 from "argon2";
import crypto from "node:crypto";

/**
 * argon2id for anything a person types: passwords and field-worker MPINs.
 * A 6-digit MPIN has a small keyspace, so the cost here matters more than it
 * would for a password — it is paired with per-account lockout in the auth
 * service, not relied on alone.
 */
const ARGON_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB, the OWASP minimum
  timeCost: 2,
  parallelism: 1,
};

export function hashSecret(plain: string): Promise<string> {
  return argon2.hash(plain, ARGON_OPTIONS);
}

export async function verifySecret(hash: string | null, plain: string): Promise<boolean> {
  if (!hash) {
    // Spend comparable time anyway, so "no password set" and "wrong password"
    // cannot be told apart by how long the response takes.
    await argon2.hash(plain, ARGON_OPTIONS).catch(() => undefined);
    return false;
  }
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

/** Opaque tokens are stored as a SHA-256 digest; the plain value never is. */
export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** A 6-digit MPIN from a CSPRNG, without modulo bias toward low digits. */
export function randomMpin(): string {
  let out = "";
  while (out.length < 6) {
    const byte = crypto.randomBytes(1)[0];
    if (byte >= 250) continue; // reject the tail that would skew 0–9
    out += String(byte % 10);
  }
  return out;
}

export function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
