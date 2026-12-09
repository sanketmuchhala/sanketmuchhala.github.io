import type { Metadata } from "next";
import { profile } from "@/data/profile";

export const siteUrl = "https://sanketmuchhala.com";
export const siteDescription =
  "Sanket Muchhala — AI/ML engineer building applied AI systems, LLM and agent workflows, and practical software tools.";
export const socialImage = {
  url: "/social-preview.png",
  width: 1200,
  height: 630,
  alt: "Sanket Muchhala — AI/ML Engineer. Applied AI systems, LLMs and agent workflows.",
};

export type PageMetadataOptions = {
  /** "website" (default) or "article" for dated writing. */
  ogType?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
};

/** Normalize a route to a canonical, trailing-slashed absolute path. */
function canonicalPath(pathname: string): string {
  const withSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return withSlash.endsWith("/") ? withSlash : `${withSlash}/`;
}

/** Give each page its own canonical and complete social card metadata. */
export function pageMetadata(
  title: string,
  description: string,
  pathname: string,
  /** A bare string is shorthand for `{ publishedTime }`. */
  options?: string | PageMetadataOptions,
): Metadata {
  const opts: PageMetadataOptions =
    typeof options === "string" ? { publishedTime: options } : (options ?? {});
  const canonical = canonicalPath(pathname);
  const isArticle = opts.ogType === "article" || Boolean(opts.publishedTime);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: profile.name,
      locale: "en_US",
      type: isArticle ? "article" : "website",
      ...(opts.publishedTime
        ? { publishedTime: opts.publishedTime, authors: [profile.name] }
        : {}),
      ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      site: "@sanketmuchhala",
      title,
      description,
      images: [socialImage],
    },
  };
}
