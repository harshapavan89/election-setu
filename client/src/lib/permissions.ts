import type { RoleName, Session, SessionRole } from "@/types";

/** Role strength, highest first. Used for "at least this role" checks. */
const RANK: Record<RoleName, number> = {
  SUPER_ADMIN: 4,
  ORG_OWNER: 3,
  MANAGER: 2,
  SUB_ID: 1,
};

export function primaryRole(roles: SessionRole[]): RoleName {
  return roles.reduce<RoleName>(
    (best, r) => (RANK[r.role] > RANK[best] ? r.role : best),
    "SUB_ID",
  );
}

export function hasRole(session: Session | null, ...roles: RoleName[]): boolean {
  if (!session) return false;
  return session.roles.some((r) => roles.includes(r.role));
}

export function atLeast(session: Session | null, role: RoleName): boolean {
  if (!session) return false;
  return RANK[primaryRole(session.roles)] >= RANK[role];
}

/**
 * Fine-grained permission check. A flag set on any of the user's roles grants
 * it; ORG_OWNER and SUPER_ADMIN hold everything implicitly.
 *
 * This mirrors the server check — it is a UI convenience, never the
 * enforcement point. The API re-checks every call.
 */
export function can(session: Session | null, permission: string): boolean {
  if (!session) return false;
  if (atLeast(session, "ORG_OWNER")) return true;
  return session.roles.some((r) => r.permissions?.[permission] === true);
}

/** Ward ids this user may see; empty array means "all wards in the org". */
export function wardScope(session: Session | null): string[] {
  if (!session || atLeast(session, "ORG_OWNER")) return [];
  return session.roles.map((r) => r.wardId).filter((id): id is string => Boolean(id));
}
