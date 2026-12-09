import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { ExperienceWave } from "@/components/experience-wave";

export const metadata: Metadata = pageMetadata(
  "Experience · Sanket Muchhala",
  "Work, education, and certifications of Sanket Muchhala, AI/ML engineer.",
  "/experience/",
);

export default function ExperiencePage() {
  return (
    <CenteredPage>
      <section id="experience" aria-labelledby="experience-heading" className="flex h-full min-h-0 flex-col">
        <div className="flex items-baseline justify-between border-b border-border pb-3">
          <h1 id="experience-heading" className="text-sm font-medium text-primary">
            Experience &amp; Education
          </h1>
          <a
            href="/resume/"
            className="font-mono text-xs text-muted transition-colors hover:text-primary"
          >
            resume ↗
          </a>
        </div>
        <ExperienceWave />
      </section>
    </CenteredPage>
  );
}
