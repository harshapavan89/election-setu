"use client";

import { cn } from "@/lib/cn";

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "tap relative h-8 w-14 shrink-0 rounded-pill transition",
        checked ? "bg-accent" : "bg-grey-soft",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span
        className={cn(
          "absolute top-1 size-6 rounded-full transition-all",
          checked ? "left-7 bg-navy" : "left-1 bg-white",
        )}
      />
    </button>
  );
}
