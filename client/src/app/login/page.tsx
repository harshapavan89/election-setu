"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Kept so old links and bookmarks still land somewhere. Sign-in now starts
 * at the role chooser, because an Admin and a Volunteer need different
 * screens: only an Admin can create an account.
 */
export default function LoginRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/welcome");
  }, [router]);

  return null;
}
