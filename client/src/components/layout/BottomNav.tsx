"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Settings } from "lucide-react";
import { LanguageButton } from "@/components/common/LanguagePicker";
import { cn } from "@/lib/cn";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { NAV_BY_ROLE } from "./navConfig";

export function BottomNav() {
  const pathname = usePathname();
  const { role } = useAuth();
  const { t } = useLocale();

  const items = NAV_BY_ROLE[role];

  const isActive = (match: string[]) =>
    match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  return (
    <nav
      aria-label={t("nav", "home")}
      className={cn(
        "safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 backdrop-blur",
        "lg:hidden",
      )}
    >
      <ul className="mx-auto flex max-w-2xl">
        {items.map((item) => {
          const active = isActive(item.match);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "tap flex h-[68px] flex-col items-center justify-center gap-1",
                  active ? "text-navy" : "text-navy-500",
                )}
              >
                <Icon size={24} strokeWidth={active ? 2.4 : 1.9} />
                <span className={cn("text-[13px]", active ? "font-bold" : "font-medium")}>
                  {t("nav", item.labelKey)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The desktop navigation: the same destinations as the bottom bar, as a
 * sticky sidebar from `lg` up. It carries the brand, the primary
 * destinations, and the two controls that live in the mobile app bar —
 * settings and language — so nothing is reachable on a phone but not on a
 * desktop.
 */
export function SideNav() {
  const pathname = usePathname();
  const { role } = useAuth();
  const { t } = useLocale();
  const items = NAV_BY_ROLE[role];

  const isActive = (prefixes: string[]) =>
    prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  const link = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-card px-3 py-2.5 text-[15px] font-semibold transition",
      active ? "bg-navy text-white" : "text-navy-500 hover:bg-subtle",
    );

  return (
    <nav
      aria-label="Primary"
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface/70 px-3 py-5 lg:flex"
    >
      <Link href="/dashboard" className="mb-6 flex items-center gap-2.5 px-2">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white shadow-sm">
          <Image src="/logo-mark.png" alt="" width={40} height={40} className="size-10 object-contain" />
        </span>
        <span className="text-[20px] font-extrabold leading-none text-navy">
          Election<span className="text-accent">Setu</span>
        </span>
      </Link>

      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.match);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={active ? "page" : undefined} className={link(active)}>
                <Icon size={20} />
                {t("nav", item.labelKey)}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto space-y-1 border-t border-line pt-3">
        <Link href="/notifications" className={link(isActive(["/notifications"]))}>
          <Bell size={20} />
          {t("settings", "notifications")}
        </Link>
        <Link href="/settings" className={link(isActive(["/settings"]))}>
          <Settings size={20} />
          {t("nav", "settings")}
        </Link>
        <div className="px-1 pt-1">
          <LanguageButton tone="onCream" showCode className="w-full justify-start gap-2 px-3 py-2.5" />
        </div>
      </div>
    </nav>
  );
}
