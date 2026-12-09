import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-metadata";
import { projects } from "@/data/projects";
import { writing } from "@/data/writing";

export const dynamic = "force-static";

const base = siteUrl;

/**
 * Canonical HTML routes only — non-HTML agent endpoints (llms.txt,
 * profile.json, feed.xml) stay out of sitemap.xml on purpose.
 */
export const includeProjectPages = true;

const projectPages: MetadataRoute.Sitemap = projects.map((p) => ({
  url: `${base}/projects/${p.id}/`,
  changeFrequency: "monthly" as const,
  priority: 0.7,
}));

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
