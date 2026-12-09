import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-metadata";
import { writing } from "@/data/writing";

export const dynamic = "force-static";

const base = siteUrl;

/**
 * Canonical HTML routes only — non-HTML agent endpoints (llms.txt,
 * profile.json, feed.xml) stay out of sitemap.xml on purpose.
 *
 * Project detail URLs (/projects/[slug]/) are generated but kept static:
 * flip `includeProjectPages` to true once the project pages ship with
 * canonical metadata and JSON-LD wired (Claude's branch owns those files).
 */
export const includeProjectPages = false;

// Filled in at integration time (Claude's branch owns src/app/projects/*):
// map each project to its canonical `/projects/<slug>/` URL and spread below.
const projectPages: MetadataRoute.Sitemap = [];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/building/`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/projects/`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/experience/`, changeFrequency: "yearly", priority: 0.8 },
    { url: `${base}/certifications/`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${base}/terminal/`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${base}/writing/`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/spaces/`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/skill-map/`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/resume/`, changeFrequency: "monthly", priority: 0.6 },
    ...(includeProjectPages ? projectPages : []),
    ...writing
      .filter((w) => w.href.startsWith("/"))
      .map((w) => ({
        url: `${base}${w.href}`,
        lastModified: w.date,
        changeFrequency: "yearly" as const,
        priority: 0.5,
      })),
  ];
}
