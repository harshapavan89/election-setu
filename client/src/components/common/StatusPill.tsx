import { cn } from "@/lib/cn";
import type { VoterTag } from "@/types";

const STYLES: Record<VoterTag, { pill: string; dot: string }> = {
  GREEN: { pill: "bg-green-soft text-green", dot: "bg-green" },
  RED: { pill: "bg-red-soft text-red", dot: "bg-red" },
  YELLOW: { pill: "bg-yellow-soft text-yellow", dot: "bg-yellow" },
  UNTAGGED: { pill: "bg-grey-soft text-navy-500", dot: "bg-grey" },
};

export function StatusPill({
  tag,
  label,
  className,
}: {
  tag: VoterTag;
  label: string;
  className?: string;
}) {
  const style = STYLES[tag];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-pill px-3 py-1.5 text-sm font-semibold",
        style.pill,
        className,
      )}
    >
      <span className={cn("size-2.5 rounded-full", style.dot)} aria-hidden />
      {label}
    </span>
  );
}

export function StatusDot({ tag, className }: { tag: VoterTag; className?: string }) {
  return <span className={cn("size-3 rounded-full", STYLES[tag].dot, className)} aria-hidden />;
}
