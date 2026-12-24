"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthProvider";
import type { RoleName } from "@/types";

/**
 * Client-side route protection. This is a convenience for the person using
 * the app — it keeps them out of screens that would fail anyway. It is not
 * the security boundary: the API authorizes every request on its own.
 */
export function AuthGuard({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: RoleName[];
}) {
  const { status, session, hasRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/welcome/?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  if (status === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream" aria-busy="true">
        <Loader2 size={28} className="animate-spin text-navy" />
      </div>
    );
  }

  if (status === "unauthenticated" || !session) return null;

  if (roles && !hasRole(...roles)) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream px-6 text-center">
        <div>
          <p className="text-lg font-bold text-navy">This screen is not available to you.</p>
          <p className="mt-1 text-sm text-muted">
            Your account does not have access to this part of ElectionSetu.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
