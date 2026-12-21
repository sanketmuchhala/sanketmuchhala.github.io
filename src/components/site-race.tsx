"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import type { Project } from "@/data/projects";
import { siteActivity, siteActivityAsOf, siteHistoryStart } from "@/data/site-activity";
import { ArrowUpRight } from "./icons";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const H = 132;
const PAD_TOP = 14;
const PAD_BOTTOM = 4;

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const domainOf = (s: Project) => (s.live ? host(s.live) : s.name);
const eyebrow = "font-mono text-[10px] uppercase tracking-widest text-muted";
/** Each site's own color (globals.css), the same in the strip, line, and dot. */
const colorOf = (id: string) => `var(--site-${id})`;

const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const weekDate = (i: number) => new Date(parse(siteHistoryStart).getTime() + i * 7 * 86_400_000);
const monthYear = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const shortDate = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;

function since(iso: string) {
  const days = Math.round((parse(siteActivityAsOf).getTime() - parse(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

/** Running totals, null before the site's first commit, so lines start when it did. */
function cumulative(weeks: number[]) {
  let sum = 0;
  return weeks.map((v) => {
    sum += v;
    return sum === 0 ? null : sum;
  });
}

/**
 * Every live site as a line of total commits over time, on one shared
 * calendar: when each one began, how fast it grew, which are still moving.
 * Scrubbing the chart moves every count to that week.
 */
export function SiteRace({ sites, initialSiteId }: { sites: Project[]; initialSiteId?: string }) {
  const [active, setActive] = useState(() => Math.max(0, sites.findIndex((site) => site.id === initialSiteId)));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [scrub, setScrub] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const lines = useMemo(
    () => sites.map((s) => cumulative(siteActivity[s.id]?.history ?? [])),
    [sites],
  );
  const N = Math.max(...lines.map((l) => l.length), 1);
  const top = Math.max(...lines.flatMap((l) => l.map((v) => v ?? 0)), 1);
  const x = (i: number) => (i / Math.max(1, N - 1)) * width;
  const y = (v: number) => PAD_TOP + (1 - v / top) * (H - PAD_TOP - PAD_BOTTOM);
  const at = scrub ?? N - 1;

  const pathOf = (line: (number | null)[]) => {
    let d = "";
    line.forEach((v, i) => {
      if (v === null) return;
      d += `${d ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    });
    return d;
  };

  const yearTicks = Array.from({ length: N }, (_, i) => i).filter(
    (i) => i > 0 && weekDate(i).getUTCFullYear() !== weekDate(i - 1).getUTCFullYear(),
  );

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - rect.left) / rect.width) * (N - 1));
    setScrub(Math.max(0, Math.min(N - 1, i)));
  }

  // A click on the chart picks the line nearest the pointer.
  function onPick(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const pickedWeek = Math.max(0, Math.min(N - 1, Math.round(((e.clientX - rect.left) / rect.width) * (N - 1))));
    setScrub(pickedWeek);
    const py = ((e.clientY - rect.top) / rect.height) * H;
    let best = active;
    let bestD = Infinity;
    lines.forEach((l, k) => {
      const v = l[pickedWeek];
      if (v == null) return;
      const d = Math.abs(y(v) - py);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    setActive(best);
  }

  function onSiteKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = sites.length - 1;
    else if (event.key === "ArrowRight") next = (index + 1) % sites.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + sites.length) % sites.length;
    else return;
    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  function onChartKey(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = N - 1;
    else if (event.key === "ArrowLeft") next = Math.max(0, at - 1);
    else if (event.key === "ArrowRight") next = Math.min(N - 1, at + 1);
    else return;
    event.preventDefault();
    setScrub(next);
  }

  const site = sites[active] ?? sites[0];
  if (!site) return <p className="pt-4 text-sm text-muted">No live sites are configured.</p>;
  const act = siteActivity[site.id];
  const thisYear = act ? act.weeks.reduce((s, v) => s + v, 0) : 0;

  return (
    <div className="page-enter flex min-h-0 flex-1 flex-col pt-4">
      {/* Each site and its count at the scrubbed week. */}
      <div role="tablist" aria-label="Sites" className="grid flex-none grid-cols-3 gap-x-4 gap-y-2 sm:grid-cols-6">
        {sites.map((p, k) => {
          const on = k === active;
          const v = lines[k][at];
          return (
            <button
              key={p.id}
              ref={(element) => { tabRefs.current[k] = element; }}
              id={`site-tab-${p.id}`}
              type="button"
              role="tab"
              aria-controls="site-details"
              tabIndex={on ? 0 : -1}
              onKeyDown={(event) => onSiteKey(event, k)}
              aria-selected={on}
              onClick={() => setActive(k)}
              onMouseEnter={() => setActive(k)}
              onFocus={() => setActive(k)}
              className={`min-w-0 border-b-2 pb-1.5 text-left transition-colors ${
                on ? "" : "border-transparent hover:border-border"
              }`}
              style={on ? { borderColor: colorOf(p.id) } : undefined}
            >
              <span className={`flex items-center gap-1.5 font-mono text-[10px] ${on ? "text-primary" : "text-muted"}`}>
                <span aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ backgroundColor: colorOf(p.id) }} />
                <span className="truncate">{domainOf(p)}</span>
              </span>
              <span className={`block font-mono text-xs tabular-nums ${on ? "text-primary" : "text-secondary"}`}>
                {v ?? "—"} {v != null ? <span className="text-muted">commits</span> : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-none items-baseline justify-between">
        <p className={eyebrow}>Total commits, since each site began</p>
        <p className="font-mono text-[10px] text-muted tabular-nums">
          {scrub != null ? `week of ${shortDate(weekDate(scrub))}` : `as of ${shortDate(parse(siteActivityAsOf))}`}
        </p>
      </div>

      <div
        ref={boxRef}
        tabIndex={0}
        role="slider"
        aria-label="Commit history week"
        aria-valuemin={0}
        aria-valuemax={N - 1}
        aria-valuenow={at}
        aria-valuetext={`Week of ${shortDate(weekDate(at))}`}
        onKeyDown={onChartKey}
        className="relative mt-2 h-28 flex-none cursor-crosshair touch-pan-y select-none sm:h-32"
        onPointerMove={onMove}
        onPointerLeave={() => setScrub(null)}
        onPointerDown={onPick}
      >
        {width > 0 ? (
          <svg
            viewBox={`0 0 ${width} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
            aria-label="Total commits over time for each site"
          >
            {[0.33, 0.66].map((f) => (
              <line key={f} x1={0} x2={width} y1={H * f} y2={H * f} stroke="var(--canvas-stroke)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
            ))}
            <line x1={0} x2={width} y1={H - PAD_BOTTOM} y2={H - PAD_BOTTOM} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
            {lines.map((l, k) =>
              k === active ? null : (
                <path
                  key={sites[k].id}
                  d={pathOf(l)}
                  fill="none"
                  stroke={colorOf(sites[k].id)}
                  strokeWidth={1.25}
                  opacity={0.7}
                  className="transition-opacity duration-300"
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}
            {/* The chosen site: a soft fill under its line, at full strength. */}
            {(() => {
              const l = lines[active];
              const d = pathOf(l);
              const firstI = l.findIndex((v) => v != null);
              if (!d || firstI < 0) return null;
              return (
                <g key={`active-${active}`} className="page-enter">
                  <path
                    d={`${d}L${x(l.length - 1).toFixed(1)},${H - PAD_BOTTOM}L${x(firstI).toFixed(1)},${H - PAD_BOTTOM}Z`}
                    fill={colorOf(sites[active].id)}
                    opacity={0.1}
                  />
                  <path d={d} fill="none" stroke={colorOf(sites[active].id)} strokeWidth={2.25} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </g>
              );
            })()}
            {scrub != null ? (
              <line x1={x(scrub)} x2={x(scrub)} y1={0} y2={H - PAD_BOTTOM} stroke="var(--text-muted)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            ) : null}
          </svg>
        ) : null}

        {/* Dots stay round: HTML on top of the stretched SVG. */}
        {width > 0
          ? lines.map((l, k) => {
              const v = l[at];
              if (v == null) return null;
              const on = k === active;
              return (
                <span
                  key={sites[k].id}
                  aria-hidden="true"
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-[top] duration-150 ${
                    on ? "z-10 size-2 ring-2 ring-bg" : "size-1.5"
                  }`}
                  style={{ left: x(at), top: `${(y(v) / H) * 100}%`, backgroundColor: colorOf(sites[k].id) }}
                />
              );
            })
          : null}
        {/* End labels, so the lines read without the strip. */}
        {width > 0 && scrub == null
          ? lines.map((l, k) => {
              const v = l.at(-1);
              if (v == null || k !== active) return null;
              return (
                <span
                  key={sites[k].id}
                  className="pointer-events-none absolute right-0 -translate-y-[160%] whitespace-nowrap font-mono text-[10px] text-primary"
                  style={{ top: `${(y(v) / H) * 100}%` }}
                >
                  {v}
                </span>
              );
            })
          : null}
      </div>
      <div className="relative mt-1 h-3 flex-none">
        <span className="absolute left-0 font-mono text-[9px] text-muted">{monthYear(weekDate(0))}</span>
        {yearTicks.map((i) => (
          <span key={i} className="absolute -translate-x-1/2 font-mono text-[9px] text-muted" style={{ left: `${(i / Math.max(1, N - 1)) * 100}%` }}>
            {weekDate(i).getUTCFullYear()}
          </span>
        ))}
        <span className="absolute right-0 font-mono text-[9px] text-muted">now</span>
      </div>

      {/* The chosen site in words, with its numbers. */}
      <div
        key={`text-${site.id}`}
        id="site-details"
        role="tabpanel"
        aria-labelledby={`site-tab-${site.id}`}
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
          <p className="mt-1.5 text-sm leading-5 text-muted sm:[@media(max-height:860px)]:line-clamp-2">{site.highlight}</p>
        </div>
        {act ? (
          <dl className="grid h-fit grid-cols-2 gap-x-4 gap-y-2.5 sm:border-l sm:border-border sm:pl-5">
            {[
              ["Commits", `${act.total}`],
              ["Last 12 months", `${thisYear}`],
              ["Started", act.first ? monthYear(parse(act.first)) : "—"],
              ["Last commit", act.last ? since(act.last) : "—"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className={eyebrow}>{k}</dt>
                <dd className="mt-0.5 text-sm text-primary tabular-nums">{v}</dd>
              </div>
            ))}
            <div className="col-span-2">
              <dt className={eyebrow}>Source</dt>
              <dd className="mt-0.5 text-sm">
                <a
                  href={act.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary"
                >
                  {act.repo.split("/").pop()} on GitHub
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
