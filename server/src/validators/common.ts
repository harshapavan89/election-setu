import { z } from "zod";

export const uuidParam = (key = "id") => z.object({ [key]: z.string().uuid() });

export const mobileSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number.");

export const paginationQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "That is too long.");

export const mpinSchema = z.string().regex(/^\d{6}$/, "The MPIN is 6 digits.");
