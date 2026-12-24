import { Router } from "express";
import { z } from "zod";
import { authController } from "@/controllers/auth.controller";
import { authenticate } from "@/middleware/auth";
import { validate } from "@/middleware/validate";
import { loginLimiter, refreshLimiter } from "@/middleware/rateLimit";
import {
  acceptInviteSchema,
  changePasswordSchema,
  loginSchema,
  mpinLoginSchema,
  registerSchema,
  setMpinSchema,
} from "@/validators/auth.validator";

export const authRoutes = Router();

authRoutes.post("/register", validate({ body: registerSchema }), authController.register);

authRoutes.post("/login", loginLimiter, validate({ body: loginSchema }), authController.login);

authRoutes.post(
  "/login/mpin",
  loginLimiter,
  validate({ body: mpinLoginSchema }),
  authController.loginWithMpin,
);

authRoutes.post("/refresh", refreshLimiter, authController.refresh);

authRoutes.post(
  "/invite/:token/accept",
  validate({ params: z.object({ token: z.string().min(16).max(128) }), body: acceptInviteSchema }),
  authController.acceptInvite,
);

authRoutes.use(authenticate);

authRoutes.post("/logout", authController.logout);
authRoutes.get("/me", authController.me);
authRoutes.post("/mpin", validate({ body: setMpinSchema }), authController.setMpin);
authRoutes.post("/password", validate({ body: changePasswordSchema }), authController.changePassword);
