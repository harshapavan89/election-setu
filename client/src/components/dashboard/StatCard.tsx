import { Card } from "@/components/common";
import { StatusDot } from "@/components/common";
import { cn } from "@/lib/cn";
import type { VoterTag } from "@/types";

const NUMBER_COLOR: Record<VoterTag, string> = {
  GREEN: "text-green",
  RED: "text-red",
  YELLOW: "text-navy",
  UNTAGGED: "text-navy",
};

export function StatCard({ tag, value, label }: { tag: VoterTag; value: string; label: string }) {
  return (
    <Card className="px-5 py-4">
      <p className={cn("text-[40px] font-extrabold leading-none", NUMBER_COLOR[tag])}>{value}</p>
      <p className="mt-2 flex items-center gap-2 text-[15px] text-navy">
        <StatusDot tag={tag} />
        {label}
      </p>
    </Card>
  );
}
