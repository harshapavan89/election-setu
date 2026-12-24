"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { VoterDetailScreen } from "@/screens/VoterDetailScreen";

function VoterDetailFromQuery() {
  const id = useSearchParams().get("id") ?? "";
  return <VoterDetailScreen id={id} />;
}

/** Query-string twin of `/voters/[id]`, used by the Android static export. */
export default function VoterDetailQueryPage() {
  return (
    <Suspense fallback={null}>
      <VoterDetailFromQuery />
    </Suspense>
  );
}
