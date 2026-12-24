"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";

/** The orange "Help" button that floats above the bottom navigation. */
export function Fab({ label, href = "/settings" }: { label: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "tap fixed bottom-24 right-4 z-40 rounded-card bg-accent px-6 py-3.5",
        "text-[17px] font-bold text-white shadow-lg transition hover:bg-accent-dark",
        "lg:bottom-6",
      )}
    >
      {label}
    </Link>
  );
}
