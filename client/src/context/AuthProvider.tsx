"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/auth.service";
import type { RoleName, Session } from "@/types";
import { atLeast, can, hasRole, primaryRole } from "@/lib/permissions";

interface AuthContextValue {
  session: Session | null;
  status: "loading" | "authenticated" | "unauthenticated";
  role: RoleName;
  /** Adopt a session returned by one of the authService sign-in calls. */
  adopt: (session: Session) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasRole: (...roles: RoleName[]) => boolean;
  atLeast: (role: RoleName) => boolean;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthContextValue["status"]>("loading");

  const load = useCallback(async () => {
    try {
      const next = await authService.me();
      setSession(next);
      setStatus(next ? "authenticated" : "unauthenticated");
    } catch {
      setSession(null);
      setStatus("unauthenticated");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const adopt = useCallback((next: Session) => {
    setSession(next);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    setStatus("unauthenticated");
    router.push("/welcome");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      status,
      role: session ? primaryRole(session.roles) : "SUB_ID",
      adopt,
      logout,
      refresh: load,
      hasRole: (...roles) => hasRole(session, ...roles),
      atLeast: (role) => atLeast(session, role),
      can: (permission) => can(session, permission),
    }),
    [session, status, adopt, logout, load],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
