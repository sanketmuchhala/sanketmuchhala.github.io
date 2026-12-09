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

/** Give each page its own canonical and complete social card metadata. */
export function pageMetadata(
  title: string,
  description: string,
  pathname: string,
  publishedTime?: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: pathname },
    openGraph: {
      title,
      description,
      url: pathname,
      siteName: profile.name,
      locale: "en_US",
      type: publishedTime ? "article" : "website",
      ...(publishedTime ? { publishedTime, authors: [profile.name] } : {}),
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
