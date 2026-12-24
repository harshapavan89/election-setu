"use client";

import { use } from "react";
import { ConversationScreen } from "@/screens/ConversationScreen";

/** Website route; the Android build uses `/team/queries/thread/?id=`. */
export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ConversationScreen id={id} />;
}
