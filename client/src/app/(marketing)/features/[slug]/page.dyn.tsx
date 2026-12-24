import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeatureDetail from "@/components/marketing/FeatureDetail";
import { featurePages } from "@/data/featurePages";

type Slug = keyof typeof featurePages;

export function generateStaticParams() {
  return Object.keys(featurePages).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = featurePages[slug as Slug];
  return page ? { title: page.title, description: page.subtitle } : { title: "Feature" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = featurePages[slug as Slug];
  if (!data) notFound();
  return <FeatureDetail data={data} />;
}
