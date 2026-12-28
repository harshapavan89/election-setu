"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, HelpCircle } from "lucide-react";
import { LanguageButton } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";
import { cn } from "@/lib/cn";

/**
 * The frame every sign-in screen sits in: the navy bar with a back arrow and
 * a title, and a cream body. Matches the published app, where the bar is the
 * only chrome before a session exists.
 */
export function AuthShell({
  title,
  subtitle,
  help = true,
  onBack,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Hidden on the help screen itself. */
  help?: boolean;
  onBack?: () => void;
  children: React.ReactNode;
}) {
  const router = useRouter();

  return (
    <div data-zone="app" className="flex min-h-dvh flex-col bg-cream">
      <header className="sticky top-0 z-20 bg-navy px-2 py-2.5 text-white">
        <div className="mx-auto flex w-full max-w-lg items-center gap-1">
          <button
            type="button"
            onClick={onBack ?? (() => router.back())}
            aria-label="Back"
            className="tap grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/10"
          >
            <ArrowLeft size={22} />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[19px] font-bold leading-tight">{title}</p>
            {subtitle && <p className="truncate text-[13px] text-white/75">{subtitle}</p>}
          </div>

          <LanguageButton />
          {help && (
            <Link
              href="/help/login"
              aria-label="Help"
              className="tap grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/10"
            >
              <HelpCircle size={22} />
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-5 py-6">{children}</main>
    </div>
  );
}

/** The logo lockup the login screens show above the form. */
export function AuthBrand({ tag, className }: { tag?: string; className?: string }) {
  const { t } = useLocale();

  return (
    <div className={cn("flex flex-col items-center gap-2 text-center", className)}>
      {/* The badge spells out the name and the tagline itself, so it is
          shown large enough to read and without a wordmark beside it —
          a wordmark here would print the name twice. */}
      <Image
        src="/logo-mark.png"
        alt={t("common", "appName")}
        width={168}
        height={168}
        priority
        className="size-[168px] object-contain"
      />
      {tag && <p className="text-sm text-muted">{tag}</p>}
    </div>
  );
}

/** A red error strip, used identically by every screen in the flow. */
export function AuthError({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-card bg-red-soft px-3 py-2 text-sm text-red">
      {children}
    </p>
  );
}
