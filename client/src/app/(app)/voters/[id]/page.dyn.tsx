"use client";

import { use } from "react";
import { VoterDetailScreen } from "@/screens/VoterDetailScreen";

/**
 * Website route. The Android build excludes `.dyn.tsx` pages and reaches the
 * same screen through `/voters/detail/?id=` — see `lib/routes.ts`.
 */
export default function VoterDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <VoterDetailScreen id={id} />;
}
