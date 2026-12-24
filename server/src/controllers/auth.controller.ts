import type { Request, Response } from "express";
import { authService } from "@/services/auth.service";
import { created, noContent, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";
import { REFRESH_COOKIE, refreshCookieOptions } from "@/utils/tokens";
import { ApiError } from "@/utils/apiError";

function meta(req: Request) {
  return { ip: req.ip ?? null, userAgent: req.headers["user-agent"] ?? null };
}

export const authController = {
  async register(req: Request, res: Response) {
    const result = await authService.register(req.body, meta(req));
    res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions);

    req.ctx.userId = result.user.id;
    req.ctx.organizationId = result.organization.id;
    await recordAudit(req, {
      action: "auth.register",
      entityType: "Organization",
      entityId: result.organization.id,
    });

    return created(res, {
      accessToken: result.accessToken,
      user: { id: result.user.id, fullName: result.user.fullName },
      organization: { id: result.organization.id, name: result.organization.name },
    });
  },

  async login(req: Request, res: Response) {
    const { mobile, password } = req.body as { mobile: string; password: string };
    const result = await authService.loginWithPassword(mobile, password, meta(req));

    res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions);
    req.ctx.userId = result.userId;
    await recordAudit(req, { action: "auth.login", entityType: "User", entityId: result.userId });

    return ok(res, { accessToken: result.accessToken });
  },

  async loginWithMpin(req: Request, res: Response) {
    const { mobile, mpin } = req.body as { mobile: string; mpin: string };
    const result = await authService.loginWithMpin(mobile, mpin, meta(req));

    res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions);
    req.ctx.userId = result.userId;
    await recordAudit(req, { action: "auth.login.mpin", entityType: "User", entityId: result.userId });

    return ok(res, { accessToken: result.accessToken });
  },

  async refresh(req: Request, res: Response) {
    const presented = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!presented) throw ApiError.unauthenticated("Please sign in again.");

    const result = await authService.refresh(presented, meta(req));
    res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions);

    return ok(res, { accessToken: result.accessToken });
  },

  async logout(req: Request, res: Response) {
    await authService.logout(req.cookies?.[REFRESH_COOKIE], req.ctx.userId);
    res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions, maxAge: undefined });
    await recordAudit(req, { action: "auth.logout" });
    return noContent(res);
  },

  async me(req: Request, res: Response) {
    return ok(res, await authService.me(req.ctx.userId!));
  },

  async acceptInvite(req: Request, res: Response) {
    const { token } = req.params as { token: string };
    const { mpin } = req.body as { mpin: string };
    const result = await authService.acceptInvite(token, mpin);
    await recordAudit(req, {
      action: "auth.invite.accept",
      entityType: "User",
      entityId: result.userId,
    });
    return ok(res, { ok: true });
  },

  async setMpin(req: Request, res: Response) {
    await authService.setMpin(req.ctx.userId!, (req.body as { mpin: string }).mpin);
    await recordAudit(req, { action: "auth.mpin.set", entityType: "User", entityId: req.ctx.userId });
    return noContent(res);
  },

  async changePassword(req: Request, res: Response) {
    const { currentPassword, password } = req.body as {
      currentPassword: string;
      password: string;
    };
    await authService.changePassword(req.ctx.userId!, currentPassword, password);
    await recordAudit(req, {
      action: "auth.password.change",
      entityType: "User",
      entityId: req.ctx.userId,
    });
    return noContent(res);
  },
};
