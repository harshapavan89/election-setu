"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/common";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { useLocale } from "@/context/LocaleProvider";
import type { WardStat } from "@/types";
import { useLocalizedName } from "@/hooks/useLocalizedName";

const SEGMENTS = [
  { key: "green", bar: "bg-green", dot: "bg-green" },
  { key: "red", bar: "bg-red", dot: "bg-red" },
  { key: "yellow", bar: "bg-yellow", dot: "bg-yellow" },
  { key: "untagged", bar: "bg-grey", dot: "bg-grey" },
] as const;

export function WardCard({ ward }: { ward: WardStat }) {
  const { t, locale } = useLocale();
  const name = useLocalizedName();
  const [open, setOpen] = useState(false);

  const hasMohallas = Boolean(ward.mohallas?.length);

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => hasMohallas && setOpen((value) => !value)}
        aria-expanded={hasMohallas ? open : undefined}
        className="tap flex w-full items-start gap-3 px-4 pt-4 text-left"
      >
        <span className="min-w-0 flex-1 text-[17px] font-bold leading-snug text-navy">
          {name(ward.name)} - {t("common", "ward")} {ward.number}
        </span>
        <span className="flex shrink-0 items-center gap-1 pt-0.5 text-[15px] text-muted">
          {formatCount(ward.voterCount, locale)} {t("common", "voters")}
          {hasMohallas && (
            <ChevronDown
              size={18}
              className={cn("transition-transform", open && "rotate-180")}
              aria-hidden
            />
          )}
        </span>
      </button>

      {/* Stacked progress bar: one segment per tag, widths from the API. */}
      <div
        className="mx-4 mt-3 flex h-2.5 overflow-hidden rounded-pill bg-grey"
        role="img"
        aria-label={SEGMENTS.map(
          (s) => `${t("tags", `short${s.key.toUpperCase()}` as "shortGREEN")} ${ward.percentages[s.key]}%`,
        ).join(", ")}
      >
        {SEGMENTS.map((segment) => (
          <span
            key={segment.key}
            className={segment.bar}
            style={{ width: `${ward.percentages[segment.key]}%` }}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 pb-4 pt-3">
        {SEGMENTS.map((segment) => (
          <span key={segment.key} className="flex items-center gap-2 text-[15px] text-navy">
            <span className={cn("size-3 rounded-full", segment.dot)} aria-hidden />
            {ward.percentages[segment.key]}%
          </span>
        ))}
      </div>

      {open && ward.mohallas && (
        <ul className="border-t border-line bg-cream/60 px-4 py-2">
          {ward.mohallas.map((mohalla) => (
            <li
              key={mohalla.id}
              className="flex items-center justify-between py-2 text-[15px] text-navy"
            >
              <span>{name(mohalla.name)}</span>
              <span className="text-muted">
                {formatCount(mohalla.voterCount, locale)} {t("common", "voters")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
