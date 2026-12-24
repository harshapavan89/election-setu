import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "@/config/env";
import { ApiError } from "@/utils/apiError";

/**
 * Files never sit under a web root and are never served by a static handler.
 * A download is a signed, short-lived URL issued after an authorization
 * check, so holding a link is not the same as having access.
 *
 * Local disk in development; the same interface fronts S3 in production.
 */
export interface StoredFile {
  storageKey: string;
  sizeBytes: number;
  checksum: string;
}

const SIGNED_URL_TTL_SECONDS = 300;

function localPath(storageKey: string) {
  const resolved = path.resolve(env.STORAGE_DIR, storageKey);
  const root = path.resolve(env.STORAGE_DIR);
  // Defence against a key like "../../etc/passwd" reaching the filesystem.
  if (!resolved.startsWith(root + path.sep)) {
    throw ApiError.forbidden("Invalid file path.");
  }
  return resolved;
}

export const storageService = {
  async put(organizationId: string, kind: string, buffer: Buffer, extension: string): Promise<StoredFile> {
    const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
    const storageKey = path.posix.join(
      organizationId,
      kind.toLowerCase(),
      `${crypto.randomUUID()}${extension}`,
    );

    if (env.STORAGE_DRIVER === "local") {
      const target = localPath(storageKey);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, buffer);
    } else {
      throw new ApiError("INTERNAL_ERROR", "S3 storage is not configured on this deployment.");
    }

    return { storageKey, sizeBytes: buffer.byteLength, checksum };
  },

  async read(storageKey: string): Promise<Buffer> {
    if (env.STORAGE_DRIVER !== "local") {
      throw new ApiError("INTERNAL_ERROR", "S3 storage is not configured on this deployment.");
    }
    return fs.readFile(localPath(storageKey));
  },

  async remove(storageKey: string): Promise<void> {
    if (env.STORAGE_DRIVER !== "local") return;
    await fs.rm(localPath(storageKey), { force: true });
  },

  /** HMAC over id + expiry. The link cannot be edited or kept. */
  sign(fileId: string): { url: string; expiresIn: number } {
    const expires = Math.floor(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS;
    const signature = crypto
      .createHmac("sha256", env.FILE_SIGNING_SECRET)
      .update(`${fileId}.${expires}`)
      .digest("hex");
    return {
      url: `/api/files/${fileId}/download?expires=${expires}&signature=${signature}`,
      expiresIn: SIGNED_URL_TTL_SECONDS,
    };
  },

  verifySignature(fileId: string, expires: number, signature: string): boolean {
    if (!Number.isFinite(expires) || expires * 1000 < Date.now()) return false;
    const expected = crypto
      .createHmac("sha256", env.FILE_SIGNING_SECRET)
      .update(`${fileId}.${expires}`)
      .digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  },
};
