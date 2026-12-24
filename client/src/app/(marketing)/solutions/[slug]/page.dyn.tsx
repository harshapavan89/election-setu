import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SolutionDetail from "@/components/marketing/SolutionDetail";
import { solutionPages } from "@/data/solutionPages";

type Slug = keyof typeof solutionPages;

export function generateStaticParams() {
  return Object.keys(solutionPages).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = solutionPages[slug as Slug];
  return page ? { title: page.title, description: page.subtitle } : { title: "Solution" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = solutionPages[slug as Slug];
  if (!data) notFound();
  return <SolutionDetail data={data} />;
}
