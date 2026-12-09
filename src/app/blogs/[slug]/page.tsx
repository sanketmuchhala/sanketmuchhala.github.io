import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { writing } from "@/data/writing";

/** Only posts hosted on this site; external entries link out directly. */
const hosted = writing.filter((entry) => entry.href.startsWith("/blogs/"));

export const dynamicParams = false;

export function generateStaticParams() {
  return hosted.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blogs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const entry = hosted.find((e) => e.slug === slug);
  if (!entry) return {};
  return pageMetadata(`${entry.title} · Sanket Muchhala`, entry.description, entry.href, entry.date);
}

export default async function WritingPage({ params }: PageProps<"/blogs/[slug]">) {
  const { slug } = await params;
  const entry = hosted.find((e) => e.slug === slug);
  if (!entry) notFound();

  // Post bodies are authored HTML checked into content/writing.
  const html = await readFile(
    path.join(process.cwd(), "content", "writing", `${entry.slug}.html`),
    "utf8",
  );

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: entry.title,
    description: entry.description,
    datePublished: entry.date,
    url: `${siteUrl}${entry.href}`,
    mainEntityOfPage: `${siteUrl}${entry.href}`,
    author: { "@id": `${siteUrl}/#person` },
    image: `${siteUrl}/social-preview.png`,
  };

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl outline-none px-6 py-16 sm:py-20">
      <article>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        <header className="space-y-3 border-b border-border pb-6">
          <Link
            href="/writing/"
            className="font-mono text-xs text-muted transition-colors hover:text-primary"
          >
            ← Writing
          </Link>
          <h1 className="text-2xl font-medium tracking-tight text-primary">
            {entry.title}
          </h1>
          <time
            dateTime={entry.date}
            className="block font-mono text-xs text-muted tabular-nums"
          >
            {entry.date}
          </time>
        </header>
        <div className="prose-post pt-8" dangerouslySetInnerHTML={{ __html: html }} />
      </article>
    </main>
  );
}
