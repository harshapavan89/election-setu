"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ConversationScreen } from "@/screens/ConversationScreen";

function ConversationFromQuery() {
  const id = useSearchParams().get("id") ?? "";
  return <ConversationScreen id={id} />;
}

/** Query-string twin of `/team/queries/[id]`, used by the Android build. */
export default function ConversationQueryPage() {
  return (
    <Suspense fallback={null}>
      <ConversationFromQuery />
    </Suspense>
  );
}
