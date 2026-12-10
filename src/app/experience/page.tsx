import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { ExperienceTimeline } from "@/components/experience-timeline";
import { timelineEntries } from "@/data/experience";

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
        className="experience-page flex h-full min-h-0 flex-col"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-3">
          <h1 id="experience-heading" className="text-[clamp(1rem,4vw,1.25rem)] font-medium text-primary md:text-sm">
            Journey
          </h1>
          <p className="font-mono text-xs text-muted tabular-nums">
            2018 — Present ·{" "}
            <a href="/resume/" className="inline-flex min-h-11 items-center whitespace-nowrap transition-colors hover:text-primary lg:min-h-0">
              resume ↗
            </a>
          </p>
        </div>
        <ExperienceTimeline />
      </section>
      <TimelineText />
    </CenteredPage>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const month = (ym: string | null) => {
  if (!ym) return "Present";
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

/**
 * Every stint in full, newest first, in the initial HTML. The timeline
 * shows one stint at a time and switches in the browser; this is the
 * version crawlers, assistants without scripts, and screen readers get.
 */
function TimelineText() {
  const newestFirst = [...timelineEntries].sort((a, b) => b.start.localeCompare(a.start));
  return (
    <section aria-labelledby="timeline-text-heading" className="sr-only">
      <h2 id="timeline-text-heading">Work and education, in full</h2>
      <ol>
        {newestFirst.map((e) => (
          <li key={e.id}>
            <h3>
              {e.title}, {e.org}
            </h3>
            <p>
              {e.track === "work" ? "Work" : "Education"} · {e.place} ·{" "}
              <time dateTime={e.start}>{month(e.start)}</time> –{" "}
              {e.end ? <time dateTime={e.end}>{month(e.end)}</time> : "Present"}
            </p>
            {e.points.length ? (
              <ul>
                {e.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            ) : null}
            {e.stack ? <p>Stack: {e.stack.join(", ")}.</p> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
