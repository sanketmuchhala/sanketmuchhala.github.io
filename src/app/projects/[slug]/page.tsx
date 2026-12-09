import type { Metadata } from "next";
import { LegacyRedirect } from "@/components/legacy-redirect";
import { legacyProjectSlugs, legacyProjectTargets } from "@/data/legacy-routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return legacyProjectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const target = legacyProjectTargets[slug] ?? "/projects/";
  return {
    title: "Moved · Sanket Muchhala",
    alternates: { canonical: target.split("#")[0] },
    robots: { index: false, follow: true },
  };
}

export default async function LegacyProjectPage({
  params,
}: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  return <LegacyRedirect to={legacyProjectTargets[slug] ?? "/projects/"} />;
}
