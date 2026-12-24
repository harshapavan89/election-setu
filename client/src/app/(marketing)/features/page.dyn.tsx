import type { Metadata } from "next";
import CatalogPage from "@/components/marketing/CatalogPage";
import { navigationFeatures } from "@/data/features";

export const metadata: Metadata = { title: "Features" };

export default function Page() {
  return (
    <CatalogPage
      title="Explore ElectionSetu Features"
      description="Explore the available platform features and workflows."
      items={navigationFeatures}
    />
  );
}
