"use client";

import Link from "next/link";
import { Card, StatusPill } from "@/components/common";
import { initial } from "@/lib/format";
import type { Voter } from "@/types";
import { voterHref } from "@/lib/routes";
import { useLocalizedName } from "@/hooks/useLocalizedName";

export function VoterCard({ voter, tagLabel }: { voter: Voter; tagLabel: string }) {
  const name = useLocalizedName();

  return (
    <Card className="transition active:bg-cream">
      <Link href={voterHref(voter.id)} className="tap flex items-center gap-4 px-4 py-3.5">
        <span
          className="grid size-14 shrink-0 place-items-center rounded-full bg-grey-soft text-[22px] font-bold text-navy"
          aria-hidden
        >
          {initial(name(voter.name))}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[19px] font-bold leading-snug text-navy">
            {name(voter.name)}
          </span>
          <span className="mt-0.5 block truncate text-[15px] text-muted">
            {name(voter.relationName)} · S.No. {voter.serialNo}
          </span>
        </span>

        <StatusPill tag={voter.tag} label={tagLabel} />
      </Link>
    </Card>
  );
}
