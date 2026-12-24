"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Everything the Android shell needs that a browser gives for free.
 *
 * Mounted from `Providers`, so it runs in both targets; on the website
 * `Capacitor.isNativePlatform()` is false and the whole effect returns
 * immediately. The plugins are imported dynamically so the website bundle
 * never pays for them.
 *
 *  - Status bar painted navy, matching the app bar.
 *  - Splash screen hidden once React has actually mounted, rather than on a
 *    fixed timer that can uncover a blank WebView.
 *  - Hardware back button walks the history and, on a root tab, asks before
 *    closing the app instead of dropping the user out mid-campaign.
 */

/** Tabs of the bottom navigation: back from here leaves the app. */
const ROOT_PATHS = ["/dashboard", "/voters", "/studio", "/team", "/welcome", "/"];

function isRoot(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return ROOT_PATHS.includes(normalized);
}

export function NativeBridge() {
  const router = useRouter();
  const pathname = usePathname();

  // Status bar + splash: once, on mount.
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (cancelled || !Capacitor.isNativePlatform()) return;

      const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([
        import("@capacitor/status-bar"),
        import("@capacitor/splash-screen"),
      ]);

      try {
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: "#1b2a4b" });
      } catch {
        // Older devices refuse setBackgroundColor; the theme colour still applies.
      }
      await SplashScreen.hide();
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Hardware back button: re-registered whenever the route changes, so the
  // handler always sees the current path.
  useEffect(() => {
    let remove: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (cancelled || !Capacitor.isNativePlatform()) return;

      const { App } = await import("@capacitor/app");
      const handle = await App.addListener("backButton", ({ canGoBack }) => {
        if (!isRoot(pathname) && canGoBack) {
          router.back();
          return;
        }
        if (!isRoot(pathname)) {
          router.replace("/dashboard");
          return;
        }
        void App.exitApp();
      });

      if (cancelled) {
        void handle.remove();
        return;
      }
      remove = () => void handle.remove();
    })();

    return () => {
      cancelled = true;
      remove?.();
    };
  }, [pathname, router]);

  return null;
}
