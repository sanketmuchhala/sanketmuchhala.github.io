import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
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
  return {
    title: `${entry.title} · Sanket Muchhala`,
    description: entry.description,
    alternates: { canonical: entry.href },
    openGraph: { title: entry.title, description: entry.description, type: "article", url: entry.href },
  };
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

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl outline-none px-6 py-16 sm:py-20">
      <article>
        <header className="space-y-3 border-b border-border pb-6">
          <Link
            href="/#writing"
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
