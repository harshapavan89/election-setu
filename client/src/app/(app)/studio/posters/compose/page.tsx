"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PosterComposerScreen } from "@/screens/PosterComposerScreen";

function PosterComposerFromQuery() {
  const slug = useSearchParams().get("template") ?? "";
  return <PosterComposerScreen slug={slug} />;
}

/** Query-string twin of `/studio/posters/[template]`, used by the Android build. */
export default function PosterComposerQueryPage() {
  return (
    <Suspense fallback={null}>
      <PosterComposerFromQuery />
    </Suspense>
  );
}
