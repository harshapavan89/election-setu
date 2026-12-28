"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Entry screen of the Android build only (`page.mob.tsx` is outside the
 * website's `pageExtensions`). The APK's WebView always cold-starts at `/`,
 * and the marketing site is not shipped inside the app, so this hands over to
 * the dashboard; `AuthGuard` sends a signed-out user on to `/login`.
 */
export default function MobileEntryPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[var(--cream,#faf7f0)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" width={72} height={72} className="rounded-2xl" />
      <p className="text-lg font-bold tracking-tight text-[#1b2a4b]">
        Election<span className="text-[#e6891f]">Setu</span>
      </p>
      <span className="sr-only">Loading</span>
    </main>
  );
}
