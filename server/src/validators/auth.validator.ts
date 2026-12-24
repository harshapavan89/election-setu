import { z } from "zod";
import { mobileSchema, mpinSchema, passwordSchema } from "./common";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobile: mobileSchema,
  password: passwordSchema,
  email: z.string().email().max(160).optional(),
  organizationName: z.string().trim().min(2).max(160),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(100).optional(),
  constituency: z.string().trim().max(160).optional(),
});

export const loginSchema = z.object({
  mobile: mobileSchema,
  password: z.string().min(1, "Enter your password."),
});

export const mpinLoginSchema = z.object({
  mobile: mobileSchema,
  mpin: mpinSchema,
});

export const acceptInviteSchema = z.object({
  mpin: mpinSchema,
});

export const setMpinSchema = z.object({
  currentMpin: mpinSchema.optional(),
  mpin: mpinSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  password: passwordSchema,
});
