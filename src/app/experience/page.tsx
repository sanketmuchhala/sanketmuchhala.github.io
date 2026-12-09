import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { ExperienceTimeline } from "@/components/experience-timeline";

export const metadata: Metadata = pageMetadata(
  "Journey · Sanket Muchhala",
  "The journey so far: education and work timeline of Sanket Muchhala, AI/ML engineer.",
  "/experience/",
);

export default function ExperiencePage() {
  return (
    <CenteredPage>
      <section
        id="experience"
        aria-labelledby="experience-heading"
        className="flex h-full min-h-0 flex-col"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-3">
          <h1 id="experience-heading" className="text-sm font-medium text-primary">
            Journey
          </h1>
          <p className="font-mono text-xs text-muted tabular-nums">
            2018 — Present ·{" "}
            <a href="/resume/" className="transition-colors hover:text-primary">
              resume ↗
            </a>
          </p>
        </div>
        <ExperienceTimeline />
      </section>
    </CenteredPage>
  );
}
