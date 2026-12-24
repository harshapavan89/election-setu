import type { NextConfig } from "next";

/**
 * Two targets share one source tree.
 *
 *   BUILD_TARGET unset  → the website. Server-rendered Next.js, marketing
 *                         pages included, dynamic segments like /voters/[id].
 *   BUILD_TARGET=mobile → the Android bundle. A static export of the app zone
 *                         only, written to `out/` and copied into the APK by
 *                         Capacitor.
 *
 * The split is done with `pageExtensions` rather than with two copies of the
 * code: `page.dyn.tsx` is website-only (marketing pages and the dynamic
 * segments a static export cannot cold-start), `page.mob.tsx` is Android-only
 * (the entry screen), and plain `page.tsx` is in both.
 */
const isMobile = process.env.BUILD_TARGET === "mobile";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  pageExtensions: isMobile ? ["mob.tsx", "tsx"] : ["dyn.tsx", "tsx"],
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api",
    NEXT_PUBLIC_BUILD_TARGET: isMobile ? "mobile" : "web",
  },
  ...(isMobile
    ? {
        output: "export" as const,
        // The WebView serves files from disk, so every route needs its own
        // directory index and no route may depend on the image optimizer.
        trailingSlash: true,
        images: { unoptimized: true },
        distDir: "mobile-out",
      }
    : {}),
};

export default nextConfig;
