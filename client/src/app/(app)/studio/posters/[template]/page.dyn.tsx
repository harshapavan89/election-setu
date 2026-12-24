"use client";

import { use } from "react";
import { PosterComposerScreen } from "@/screens/PosterComposerScreen";

/** Website route; the Android build uses `/studio/posters/compose/?template=`. */
export default function PosterTemplatePage({
  params,
}: {
  params: Promise<{ template: string }>;
}) {
  const { template } = use(params);
  return <PosterComposerScreen slug={template} />;
}
