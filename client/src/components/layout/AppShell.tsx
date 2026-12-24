"use client";

import { BottomNav, SideNav } from "./BottomNav";

/**
 * Wraps every authenticated screen.
 *
 * Below `lg` this is the phone app: one column, fixed bottom navigation, and
 * padding so content clears the bar. From `lg` it becomes a desktop app: a
 * persistent sidebar on the left, the bottom bar gone, and the content column
 * allowed to grow. Screens opt into using that extra width themselves — the
 * dashboard spreads its stat cards four across, the list screens go two
 * columns — so nothing is simply a phone layout stretched wide.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-zone="app" className="min-h-dvh">
      <div className="mx-auto flex w-full max-w-[1400px]">
        <SideNav />
        <div className="min-w-0 flex-1 pb-[88px] lg:pb-10">{children}</div>
      </div>
      <BottomNav />
    </div>
  );
}

/**
 * Standard page padding.
 *
 * `wide` lets a screen use the full desktop column: the dashboard and the
 * voter list want it, a settings form does not — a 1200px-wide text input is
 * worse than a narrow one, not better.
 */
export function PageBody({
  children,
  className = "",
  wide = false,
}: {
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
}) {
  return (
    <main
      className={`mx-auto w-full px-4 py-5 lg:px-8 lg:py-8 ${
        wide ? "max-w-2xl lg:max-w-none" : "max-w-2xl lg:max-w-3xl"
      } ${className}`}
    >
      {children}
    </main>
  );
}
