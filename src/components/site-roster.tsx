"use client";

import { useState } from "react";
import type { Project } from "@/data/projects";
import { siteFacts, siteFactsAsOf } from "@/data/site-facts";
import { siteMetrics } from "@/data/site-metrics";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const asOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
const domainOf = (p: Project) => (p.live ? new URL(p.live).hostname.replace(/^www\./, "") : p.name);
const secs = (ms: number | null | undefined) => (ms == null ? null : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

/**
 * Sites tab: the sites as a list on the left, and on the right a card for
 * the one you point at, with its home page screenshot, what it is, and its
 * headline number in its own units.
 */
export function SiteRoster({ sites, initialSiteId }: { sites: Project[]; initialSiteId?: string }) {
  // A deep link (#project-<id>) opens on that site.
  const [active, setActive] = useState(() => Math.max(0, sites.findIndex((s) => s.id === initialSiteId)));
  const current = sites[active];

  return (
    <div className="page-enter flex min-h-0 flex-1 flex-col pt-1">
      <div className="grid min-h-0 flex-1 gap-6 pt-3 sm:grid-cols-2">
        {/* Rows share the column's height evenly, so both halves line up. */}
        <ul className="flex min-h-0 flex-col overflow-y-auto">
          {sites.map((s, i) => {
            const fact = siteFacts[s.id];
            const on = i === active;
            return (
              <li key={s.id} className="flex min-h-12 flex-1 border-b border-border first:border-t">
                <a
                  href={s.live}
                  target="_blank"
                  rel="noreferrer"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className={`group relative flex flex-1 items-center gap-4 px-3 transition-colors hover:bg-surface-hover ${on ? "bg-surface" : ""}`}
                >
                  {/* Marker for the site shown in the preview. */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-2.5 left-0 w-0.5 rounded-full transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}
                    style={{ backgroundColor: `var(--site-${s.id})` }}
                  />

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-1.5">
                      <span className={`font-serif-accent text-lg leading-tight transition-colors ${on ? "text-primary" : "text-secondary"}`}>
                        {domainOf(s)}
                      </span>
                      <span aria-hidden="true" className="text-xs text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                        ↗
                      </span>
                    </span>
                    {fact && (
                      <span className="block truncate font-mono text-[10px] text-muted">
                        <span className="text-secondary">{fact.value}</span> {fact.unit} · {fact.detail}
                      </span>
                    )}
                  </span>

                </a>
              </li>
            );
          })}
        </ul>

        {current && (
          <a
            href={current.live}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${domainOf(current)}`}
            className="hidden min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-sm transition-shadow hover:shadow-md sm:flex"
          >
            {/* A plain window bar with the address. */}
            <span className="flex items-center gap-1.5 border-b border-border px-3 py-1.5">
              {[0, 1, 2].map((d) => (
                <span key={d} className="size-1.5 rounded-full bg-[var(--canvas-stroke)]" />
              ))}
              <span className="ml-2 truncate font-mono text-[10px] text-muted">{domainOf(current)}</span>
              <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-muted">
                <span className="size-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                {secs(siteMetrics[current.id]?.lcp) ?? "live"}
              </span>
            </span>
            <span className="relative aspect-video flex-none border-b border-border">
              {sites.map((s, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- static export, local screenshots
                <img
                  key={s.id}
                  src={`/sites/${s.id}.jpg`}
                  alt={i === active ? `${domainOf(s)} home page` : ""}
                  className={`absolute inset-0 size-full object-cover object-top transition-all duration-500 ${i === active ? "scale-100 opacity-100" : "scale-[1.02] opacity-0"}`}
                />
              ))}
            </span>
            {/* What it is, and its number, under the picture. */}
            <span key={current.id} className="page-enter flex min-h-0 flex-1 flex-col gap-1.5 px-3 py-2.5">
              <span className="text-sm leading-snug text-primary">{current.summary}</span>
              <span className="line-clamp-3 text-xs leading-relaxed text-secondary">{current.highlight}</span>
              {siteFacts[current.id] && (
                <span className="mt-auto flex items-baseline justify-between gap-3 pt-1 font-mono">
                  <span className="text-base text-primary tabular-nums">
                    {siteFacts[current.id].value} <span className="text-[11px] text-muted">{siteFacts[current.id].unit}</span>
                  </span>
                  <span className="truncate text-[10px] text-muted">{siteFacts[current.id].detail}</span>
                </span>
              )}
            </span>
          </a>
        )}
      </div>

      <p className="pt-3 font-mono text-[10px] text-muted">From each site&rsquo;s public data, {asOf(siteFactsAsOf)}.</p>
    </div>
  );
}
