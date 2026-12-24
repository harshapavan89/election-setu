import { z } from "zod";

export const voterListQuery = z.object({
  q: z.string().trim().min(1).max(80).optional(),
  father: z.string().trim().min(1).max(80).optional(),
  wardId: z.string().uuid().optional(),
  mohallaId: z.string().uuid().optional(),
  tag: z.enum(["GREEN", "RED", "YELLOW", "UNTAGGED"]).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "UNKNOWN"]).optional(),
  ageMin: z.coerce.number().int().min(18).max(120).optional(),
  ageMax: z.coerce.number().int().min(18).max(120).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const tagSchema = z.object({
  tag: z.enum(["GREEN", "RED", "YELLOW", "UNTAGGED"]),
});

export const noteSchema = z.object({
  note: z.string().trim().max(500),
});

export const wardCreateSchema = z.object({
  number: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(120),
});

export const wardUpdateSchema = wardCreateSchema.partial();

export const mohallaCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
});
