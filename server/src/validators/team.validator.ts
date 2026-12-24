import { z } from "zod";
import { mobileSchema } from "./common";

const permissionsSchema = z.record(z.boolean());

export const subIdCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobile: mobileSchema,
  wardIds: z.array(z.string().uuid()).min(1, "Assign at least one ward."),
  mohallaId: z.string().uuid().nullable().optional(),
  permissions: permissionsSchema.optional(),
});

export const subIdUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  wardIds: z.array(z.string().uuid()).min(1).optional(),
  permissions: permissionsSchema.optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
});

export const managerCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobile: mobileSchema,
  wardIds: z.array(z.string().uuid()).min(1, "Assign at least one ward."),
  designation: z.string().trim().max(120).optional(),
  responsibility: z.string().trim().max(500).optional(),
});

export const managerUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  wardIds: z.array(z.string().uuid()).min(1).optional(),
  designation: z.string().trim().max(120).optional(),
  responsibility: z.string().trim().max(500).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, "Write a message.").max(4000),
  clientNonce: z.string().trim().max(64).optional(),
});

export const openConversationSchema = z.object({
  memberId: z.string().uuid(),
});
