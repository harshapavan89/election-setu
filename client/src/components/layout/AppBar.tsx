"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Settings } from "lucide-react";
import { LanguageButton } from "@/components/common/LanguagePicker";
import { useLocale } from "@/context/LocaleProvider";
import { cn } from "@/lib/cn";

/**
 * The navy app bar. Two shapes, both from the design:
 *   brand   — logo + wordmark + bell + settings + language (dashboard screens)
 *   page    — back arrow + title + subtitle + language (every inner screen)
 *
 * The design's second icon on the dashboard is a display toggle that was
 * never wired to anything. The language switcher takes that slot rather than
 * crowding a 375px bar with a third control, and it repeats on inner screens
 * so the app can be switched from wherever the user happens to be.
 */
export function AppBar({
  variant = "page",
  title,
  subtitle,
  unreadCount = 0,
  backHref,
}: {
  variant?: "brand" | "page";
  title?: string;
  subtitle?: string;
  unreadCount?: number;
  backHref?: string;
}) {
  const { t } = useLocale();
  const router = useRouter();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 bg-navy text-white",
        // On a desktop the sidebar already carries the brand, the bell, the
        // gear and the language control, so the brand bar would only repeat
        // itself. Inner pages keep their bar: that is the page heading.
        variant === "brand" && "lg:hidden",
      )}
    >
      <div className="mx-auto flex min-h-[72px] max-w-5xl items-center gap-3 px-4 py-3">
        {variant === "brand" ? (
          <Link href="/dashboard" className="flex min-w-0 flex-1 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white">
              <Image src="/logo-mark.png" alt="" width={40} height={40} className="size-10 object-contain" />
            </span>
            <span className="truncate text-[22px] font-extrabold leading-none">
              {t("common", "appName")}
            </span>
          </Link>
        ) : (
          <>
            <button
              type="button"
              onClick={() => (backHref ? router.push(backHref) : router.back())}
              aria-label="Go back"
              className="tap -ml-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/10"
            >
              <ArrowLeft size={24} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] font-extrabold leading-tight text-balance">{title}</h1>
              {subtitle && <p className="truncate text-[15px] text-white/80">{subtitle}</p>}
            </div>
          </>
        )}

        {variant === "brand" && (
          <>
            <Link
              href="/notifications"
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
              className="tap relative grid size-9 shrink-0 place-items-center rounded-full hover:bg-white/10"
            >
              <Bell size={22} className={cn(unreadCount > 0 && "text-accent")} />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-red px-1 text-[11px] font-bold">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            <SettingsLink />
            <LanguageButton />
          </>
        )}

        {/* The sidebar carries this from `lg` up; two would be clutter. */}
        {variant === "page" && <LanguageButton className="lg:hidden" />}
      </div>
    </header>
  );
}

/** The gear the published app shows beside the bell on both dashboards. */
function SettingsLink() {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      className="tap grid size-9 shrink-0 place-items-center rounded-full text-white/90 hover:bg-white/10"
    >
      <Settings size={22} />
    </Link>
  );
}

/** Admin variant: the organization name sits above "Admin Dashboard". */
export function AdminAppBar({
  organizationName,
  subtitle,
  unreadCount = 0,
}: {
  organizationName: string;
  subtitle: string;
  unreadCount?: number;
}) {
  return (
    <header className="sticky top-0 z-30 bg-navy text-white">
      <div className="mx-auto flex min-h-[72px] max-w-5xl items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[26px] font-extrabold leading-tight">{organizationName}</h1>
          <p className="truncate text-[15px] text-white/80">{subtitle}</p>
        </div>
        <Link
          href="/notifications"
          aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
          className="tap relative grid size-9 shrink-0 place-items-center rounded-full hover:bg-white/10"
        >
          <Bell size={22} className="text-accent" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-red px-1 text-[11px] font-bold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>
        <SettingsLink />
        <LanguageButton />
      </div>
    </header>
  );
}
