"use client";

import { useState } from "react";
import { Languages } from "lucide-react";
import { Sheet } from "./Sheet";
import { useLocale } from "@/context/LocaleProvider";
import { LOCALES, type Locale } from "@/i18n";
import { cn } from "@/lib/cn";

/**
 * Language choice, in one place.
 *
 * `LanguageSheet` is the list itself; `LanguageButton` is the control that
 * opens it and shows the current language in two letters, so a worker can see
 * what the app is set to without opening anything. The button sits in the app
 * bar of every screen and on the login screen, because the people using this
 * app in the field are not the people who set it up, and the first thing a
 * Telugu speaker handed a phone in Hindi needs is a way out.
 *
 * Changing the language re-renders every string through `useLocale`, so the
 * whole app switches at once — there is no reload and no per-screen setting.
 */

/** "हिं" / "EN" / "తె" — the shortest honest label in each script. */
const SHORT: Record<Locale, string> = {
  hi: "हिं",
  en: "EN",
  te: "తె",
};

export function LanguageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale, setLocale } = useLocale();

  return (
    <Sheet open={open} onClose={onClose} title={t("settings", "language")}>
      <ul className="space-y-2">
        {LOCALES.map((item) => {
          const active = locale === item.code;
          return (
            <li key={item.code}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setLocale(item.code);
                  onClose();
                }}
                className={cn(
                  "tap flex w-full items-center justify-between rounded-card border px-4 py-3.5 text-left",
                  active
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-cream text-navy",
                )}
              >
                <span className="text-[17px] font-semibold">{item.label}</span>
                <span className="text-[14px] opacity-70">{item.native}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

export function LanguageButton({
  tone = "onNavy",
  showCode = false,
  className,
}: {
  /** `onNavy` for the app bar, `onCream` for the login screen. */
  tone?: "onNavy" | "onCream";
  /**
   * Show the two-letter code beside the globe. Off in the app bar, where the
   * 375px design has no room for it beside the wordmark; on at login, where
   * the current language is the one thing a new user needs to read.
   */
  showCode?: boolean;
  className?: string;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const current = LOCALES.find((item) => item.code === locale);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Language: ${current?.native ?? "English"}. Change language`}
        className={cn(
          "tap flex shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold",
          showCode ? "px-2.5 py-1.5" : "size-9",
          tone === "onNavy"
            ? "text-white hover:bg-white/10"
            : "border border-line bg-surface text-navy hover:bg-subtle",
          className,
        )}
      >
        <Languages size={showCode ? 20 : 22} aria-hidden />
        {showCode && <span>{SHORT[locale]}</span>}
      </button>

      <LanguageSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
