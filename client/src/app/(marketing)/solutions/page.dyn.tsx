import type { Metadata } from "next";
import CatalogPage from "@/components/marketing/CatalogPage";
import { solutionsData } from "@/data/features";

export const metadata: Metadata = { title: "Solutions" };

export default function Page() {
  return (
    <CatalogPage
      title="Election Solutions"
      description="Explore ElectionSetu solutions for different election levels."
      items={solutionsData}
    />
  );
}
