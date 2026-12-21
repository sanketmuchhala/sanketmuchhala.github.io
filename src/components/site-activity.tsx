"use client";

import { useState } from "react";
import type { Project } from "@/data/projects";
import { siteActivity, siteActivityAsOf, siteActivityStart } from "@/data/site-activity";
import { ArrowUpRight } from "./icons";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const domainOf = (s: Project) => (s.live ? host(s.live) : s.name);
const eyebrow = "font-mono text-[10px] uppercase tracking-widest text-muted";

const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const weekStart = (i: number) => new Date(parse(siteActivityStart).getTime() + i * 7 * 86_400_000);
const shortDate = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
const monthYear = (iso: string) => {
  const d = parse(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/** "3 days ago", measured from when the data was pulled, so it never drifts. */
function since(iso: string) {
  const days = Math.round((parse(siteActivityAsOf).getTime() - parse(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

/** Month labels: the first week that starts in each month. */
const WEEK_COUNT = Object.values(siteActivity)[0]?.weeks.length ?? 52;
const monthTicks = Array.from({ length: WEEK_COUNT }, (_, i) => i).filter(
  (i) => i === 0 || weekStart(i).getUTCMonth() !== weekStart(i - 1).getUTCMonth(),
);

function Spark({ weeks, on }: { weeks: number[]; on: boolean }) {
  const max = Math.max(...weeks, 1);
  const w = 100;
  const h = 18;
  const d = weeks
    .map((v, i) => `${i ? "L" : "M"}${((i / (weeks.length - 1)) * w).toFixed(1)},${(h - (v / max) * (h - 2) - 1).toFixed(1)}`)
    .join("");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="mt-1 h-4 w-full">
      <path
        d={d}
        fill="none"
        stroke={on ? "var(--accent)" : "var(--canvas-stroke-strong)"}
        strokeWidth={1.25}
        vectorEffect="non-scaling-stroke"
        className="transition-[stroke] duration-300"
      />
    </svg>
  );
}

/**
 * The live sites, measured by how they are being built: a year of weekly
 * commits from each public repo. Pick a site from the strip; its year shows
 * as bars, with the write-up and numbers underneath.
 */
export function SiteActivityView({ sites }: { sites: Project[] }) {
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const site = sites[active];
  const act = siteActivity[site.id];
  const weeks = act?.weeks ?? [];
  const max = Math.max(...weeks, 1);
  const yearCommits = weeks.reduce((s, v) => s + v, 0);
  const activeWeeks = weeks.filter((v) => v > 0).length;
  const busiest = weeks.indexOf(Math.max(...weeks));

  return (
    <div className="page-enter flex min-h-0 flex-1 flex-col pt-4">
      {/* Every site, with its year as a sparkline. */}
      <div role="tablist" aria-label="Sites" className="grid flex-none grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
        {sites.map((p, i) => {
          const a = siteActivity[p.id];
          const on = i === active;
          const n = a ? a.weeks.reduce((s, v) => s + v, 0) : 0;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className={`min-w-0 border-b-2 pb-1.5 text-left transition-colors ${
                on ? "border-accent" : "border-transparent hover:border-border"
              }`}
            >
              <span className={`block truncate font-mono text-[10px] ${on ? "text-primary" : "text-muted"}`}>
                {domainOf(p)}
              </span>
              <span className={`block font-mono text-xs tabular-nums ${on ? "text-primary" : "text-secondary"}`}>
                {n} <span className="text-muted">commits</span>
              </span>
              {a ? <Spark weeks={a.weeks} on={on} /> : null}
            </button>
          );
        })}
      </div>

      {/* The chosen site's year, one bar per week. */}
      <div className="mt-4 flex-none">
        <div className="flex items-baseline justify-between">
          <p className={eyebrow}>Commits per week · last 12 months</p>
          <p className="font-mono text-[10px] text-muted tabular-nums">
            {hover != null
              ? `week of ${shortDate(weekStart(hover))} · ${weeks[hover]} commit${weeks[hover] === 1 ? "" : "s"}`
              : `busiest: week of ${shortDate(weekStart(busiest))} · ${weeks[busiest] ?? 0}`}
          </p>
        </div>
        <div
          key={site.id}
          className="mt-2 flex h-16 items-end gap-[2px] border-b border-border sm:h-20"
          onMouseLeave={() => setHover(null)}
        >
          {weeks.map((v, i) => (
            <span
              key={i}
              onMouseEnter={() => setHover(i)}
              className="flex h-full flex-1 items-end"
              title={`Week of ${shortDate(weekStart(i))}: ${v}`}
            >
              <span
                className="block w-full rounded-t-[1px] transition-[height,background-color] duration-500 ease-out"
                style={{
                  height: v ? `${Math.max(6, (v / max) * 100)}%` : "2px",
                  backgroundColor: v
                    ? hover === i
                      ? "var(--text-primary)"
                      : "var(--accent)"
                    : "var(--border)",
                  opacity: v ? (hover == null || hover === i ? 1 : 0.55) : 1,
                }}
              />
            </span>
          ))}
        </div>
        <div className="relative mt-1 h-3">
          {monthTicks.map((i) => (
            <span
              key={i}
              className={`absolute font-mono text-[9px] text-muted ${weekStart(i).getUTCMonth() % 3 === 0 ? "" : "hidden sm:inline"}`}
              style={{ left: `${(i / WEEK_COUNT) * 100}%` }}
            >
              {MONTHS[weekStart(i).getUTCMonth()]}
            </span>
          ))}
        </div>
      </div>

      {/* The write-up and its numbers. */}
      <div
        key={`text-${site.id}`}
        className="page-enter mt-4 grid min-h-0 flex-1 gap-x-6 gap-y-3 overflow-y-auto border-t border-border pt-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
      >
        <div className="min-w-0">
          <p className={eyebrow}>{[site.domain, site.year].filter(Boolean).join(" · ")}</p>
          <a
            href={site.live}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-1 inline-flex items-baseline gap-1.5 font-serif text-2xl leading-tight text-primary transition-colors hover:text-accent"
          >
            {domainOf(site)}
            <ArrowUpRight className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
          </a>
          <p className="mt-1 text-sm leading-5 text-secondary">{site.summary}</p>
          <p className="mt-1.5 text-sm leading-5 text-muted">{site.highlight}</p>
        </div>
        {act ? (
          <dl className="grid h-fit grid-cols-2 gap-x-4 gap-y-2.5 sm:border-l sm:border-border sm:pl-5">
            {[
              ["This year", `${yearCommits} commits`],
              ["All time", `${act.total} commits`],
              ["Last commit", act.last ? since(act.last) : "—"],
              ["Active weeks", `${activeWeeks} of ${WEEK_COUNT}`],
              ["Started", act.first ? monthYear(act.first) : "—"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className={eyebrow}>{k}</dt>
                <dd className="mt-0.5 text-sm text-primary tabular-nums">{v}</dd>
              </div>
            ))}
            <div>
              <dt className={eyebrow}>Source</dt>
              <dd className="mt-0.5 text-sm">
                <a
                  href={act.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary"
                >
                  GitHub
                  <ArrowUpRight className="size-3 text-muted" />
                </a>
              </dd>
            </div>
          </dl>
        ) : null}
      </div>
    </div>
  );
}
