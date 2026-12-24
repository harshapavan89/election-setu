import multer from "multer";
import type { NextFunction, Request, Response } from "express";
import { ApiError } from "@/utils/apiError";

const MB = 1024 * 1024;

export const PDF_MAX_BYTES = 25 * MB;
export const IMAGE_MAX_BYTES = 8 * MB;

/**
 * Files are held in memory only long enough to check their magic bytes and
 * hand them to the storage service. Nothing is written under a web root.
 */
const storage = multer.memoryStorage();

export const uploadPdf = multer({
  storage,
  limits: { fileSize: PDF_MAX_BYTES, files: 1 },
}).single("file");

export const uploadImage = multer({
  storage,
  limits: { fileSize: IMAGE_MAX_BYTES, files: 1 },
}).single("file");

/** Magic-byte signatures. An extension and a Content-Type prove nothing. */
const SIGNATURES: { mime: string; bytes: number[]; offset?: number }[] = [
  { mime: "application/pdf", bytes: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  { mime: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/webp", bytes: [0x57, 0x45, 0x42, 0x50], offset: 8 }, // RIFF....WEBP
];

export function sniffMime(buffer: Buffer): string | null {
  for (const signature of SIGNATURES) {
    const offset = signature.offset ?? 0;
    if (buffer.length < offset + signature.bytes.length) continue;
    if (signature.bytes.every((byte, index) => buffer[offset + index] === byte)) {
      return signature.mime;
    }
  }
  return null;
}

/** Rejects anything whose real content is not one of `allowed`. */
export function requireFileType(...allowed: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.file) throw ApiError.validation("Please choose a file.");

    const actual = sniffMime(req.file.buffer);
    if (!actual || !allowed.includes(actual)) {
      throw new ApiError(
        "UNSUPPORTED_MEDIA_TYPE",
        `That file is not a ${allowed.map((m) => m.split("/")[1].toUpperCase()).join(" or ")}.`,
      );
    }

    // Trust what we sniffed, not what the browser claimed.
    req.file.mimetype = actual;
    next();
  };
}

/** Turns multer's own errors into the standard envelope. */
export function uploadErrors(err: unknown, _req: Request, _res: Response, next: NextFunction) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      next(new ApiError("PAYLOAD_TOO_LARGE", "That file is too large."));
      return;
    }
    next(ApiError.validation("The upload could not be read."));
    return;
  }
  next(err);
}
