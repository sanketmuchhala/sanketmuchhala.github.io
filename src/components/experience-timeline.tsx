"use client";

import { useState } from "react";
import { timelineEntries, type TimelineEntry } from "@/data/experience";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const trackColor = { education: "var(--lang-typescript)", work: "var(--accent)" } as const;

const toYearFloat = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y + (m - 1) / 12;
};

const label = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

const period = (e: TimelineEntry) => `${label(e.start)} — ${e.end ? label(e.end) : "Present"}`;

/** Fixed nine-year window for the unchanged desktop Gantt. */
const START = Math.floor(Math.min(...timelineEntries.map((e) => toYearFloat(e.start))));
const END = START + 9;
const YEAR_COUNT = END - START;
const pct = (yearFloat: number) => ((yearFloat - START) / YEAR_COUNT) * 100;
const entries = [...timelineEntries].reverse();

const trackGrid = {
  backgroundImage: `repeating-linear-gradient(to right, var(--color-border) 0, var(--color-border) 1px, transparent 1px, transparent calc(100% / ${YEAR_COUNT}))`,
};

const eyebrow = "font-mono text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums";

export function ExperienceTimeline() {
  const [selectedId, setSelectedId] = useState("progressive");
  const [mobileOpenId, setMobileOpenId] = useState<string | null>("progressive");
  const selected = timelineEntries.find((e) => e.id === selectedId) ?? timelineEntries[0];

  return (
    <div className="mt-5 flex min-h-0 flex-1 flex-col">
      {/* Phones: every role stays in reading order and expands inline. */}
      <div className="relative ml-1 border-l border-border pl-5 md:hidden">
        {entries.map((entry) => {
          const open = mobileOpenId === entry.id;
          const detailsId = `mobile-${entry.id}-details`;
          return (
            <article key={entry.id} className="relative border-b border-border last:border-b-0">
              <span
                aria-hidden="true"
                className={`absolute -left-6 top-[1.65rem] size-2 rounded-full ring-4 ring-bg ${
                  open ? "scale-125" : ""
                }`}
                style={{ backgroundColor: trackColor[entry.track] }}
              />
              <button
                type="button"
                aria-expanded={open}
                aria-controls={detailsId}
                onClick={() => setMobileOpenId(open ? null : entry.id)}
                className="min-h-11 w-full py-4 text-left"
              >
                <span className={`${eyebrow} flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap`}>
                  {period(entry)}
                  <span className="text-border" aria-hidden="true">·</span>
                  {entry.track}
                </span>
                <span className="mt-2 flex items-start justify-between gap-4">
                  <span className="text-[clamp(1rem,4.8vw,1.25rem)] font-medium leading-snug text-primary">
                    {entry.title}
                  </span>
                  <span aria-hidden="true" className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center text-lg text-muted">
                    {open ? "−" : "+"}
                  </span>
                </span>
                <span className="-mt-1 block max-w-[65ch] break-words pr-8 text-[clamp(0.9375rem,3.9vw,1rem)] leading-[1.55] text-secondary">
                  {entry.org} · {entry.place}
                </span>
              </button>
              {open ? (
                <div id={detailsId} className="page-enter pb-5 pr-1">
                  <Highlights
                    entry={entry}
                    bodyClass="break-words text-[clamp(0.9375rem,3.9vw,1rem)] leading-[1.6]"
                  />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Tablets: a compact role index beside a comfortably capped story. */}
      <div className="hidden min-h-0 flex-1 grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-6 md:grid lg:hidden">
        <div role="listbox" aria-label="Education and work timeline" className="min-w-0">
          {entries.map((entry) => {
            const isSelected = entry.id === selected.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => setSelectedId(entry.id)}
                className={`min-h-11 w-full border-b border-border border-l-2 px-3 py-3 text-left transition-colors ${
                  isSelected ? "border-l-primary bg-surface" : "border-l-transparent hover:bg-surface"
                }`}
              >
                <span className="block whitespace-nowrap font-mono text-[10px] uppercase tracking-wide text-muted">
                  {period(entry)}
                </span>
                <span className="mt-1.5 block text-[15px] font-medium leading-snug text-primary">
                  {entry.title}
                </span>
                <span className="mt-1 block break-words text-xs leading-5 text-secondary">
                  {entry.org}
                </span>
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="min-h-0 min-w-0 overflow-y-auto overscroll-contain border-l border-border pl-6">
          <ResponsiveDetails entry={selected} />
        </div>
      </div>

      {/* Desktop: preserve the original Gantt and fixed-frame presentation. */}
      <div className="hidden min-h-0 flex-1 flex-col lg:flex">
        <div className="flex flex-none">
          <div className="w-36 flex-none sm:w-44" aria-hidden="true" />
          <div className="relative h-4 flex-1">
            {Array.from({ length: YEAR_COUNT }, (_, i) => START + i).map((year) => (
              <span
                key={year}
                className={`absolute font-mono text-[9px] leading-4 text-muted tabular-nums ${
                  year % 3 === 0 ? "" : "hidden sm:inline"
                }`}
                style={{ left: `${pct(year)}%` }}
              >
                {year}
              </span>
            ))}
          </div>
        </div>

        <div role="listbox" aria-label="Education and work timeline" className="flex-none">
          {entries.map((entry) => {
            const left = pct(toYearFloat(entry.start));
            const right = entry.end ? pct(toYearFloat(entry.end)) : 100;
            const width = Math.max(right - left, 1);
            const isSelected = entry.id === selected.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-label={`${entry.title}, ${entry.org}, ${period(entry)}`}
                title={`${entry.title} · ${period(entry)}`}
                onClick={() => setSelectedId(entry.id)}
                className={`flex w-full items-center gap-3 py-[3px] text-left transition-opacity ${
                  isSelected ? "" : "opacity-65 hover:opacity-100"
                }`}
              >
                <span className="w-36 flex-none truncate text-[11px] leading-3 text-primary sm:w-44">
                  {entry.title}
                </span>
                <span className="relative h-3 flex-1" style={trackGrid} aria-hidden="true">
                  <span
                    className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-full transition-shadow ${
                      isSelected ? "outline-1 outline-offset-[3px] outline-[var(--text-primary)]" : ""
                    }`}
                    style={{ left: `${left}%`, width: `${width}%`, backgroundColor: trackColor[entry.track] }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div
          aria-live="polite"
          className="page-enter mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border pt-5"
        >
          <p className={eyebrow}>
            <span
              aria-hidden="true"
              className="mr-1.5 inline-block size-1.5 rounded-full align-middle"
              style={{ backgroundColor: trackColor[selected.track] }}
            />
            {period(selected)} · {selected.track}
          </p>
          <h2 className="mt-2.5 font-serif text-2xl leading-tight text-primary sm:text-3xl">
            {selected.title}
          </h2>
          <p className="mt-1.5 text-[15px] text-secondary">
            {selected.org} · {selected.place}
          </p>
          <Highlights entry={selected} />
        </div>
      </div>
    </div>
  );
}

function ResponsiveDetails({ entry }: { entry: TimelineEntry }) {
  return (
    <div key={entry.id} className="pb-4">
      <p className={eyebrow}>
        <span
          aria-hidden="true"
          className="mr-1.5 inline-block size-1.5 rounded-full align-middle"
          style={{ backgroundColor: trackColor[entry.track] }}
        />
        {period(entry)} · {entry.track}
      </p>
      <h2 className="mt-2.5 font-serif text-[clamp(1.5rem,3.2vw,1.875rem)] leading-tight text-primary">
        {entry.title}
      </h2>
      <p className="mt-1.5 max-w-[65ch] break-words text-[clamp(0.9375rem,1.4vw,1rem)] leading-[1.55] text-secondary">
        {entry.org} · {entry.place}
      </p>
      <Highlights
        entry={entry}
        bodyClass="break-words text-[clamp(0.9375rem,1.4vw,1rem)] leading-[1.6]"
      />
    </div>
  );
}

function Highlights({ entry, bodyClass = "text-[15px] leading-relaxed" }: { entry: TimelineEntry; bodyClass?: string }) {
  return (
    <>
      {entry.points.length > 0 ? (
        <ul className="mt-4 max-w-[65ch] space-y-2.5">
          {entry.points.map((point) => (
            <li
              key={point}
              className={`relative pl-4 text-secondary before:absolute before:left-0 before:text-muted before:content-['–'] ${bodyClass}`}
            >
              {point}
            </li>
          ))}
        </ul>
      ) : null}
      {entry.stack ? (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tools and technologies">
          {entry.stack.map((tool) => (
            <li
              key={tool}
              className="max-w-full break-words rounded-full border border-border px-2.5 py-1 font-mono text-[11px] leading-4 text-secondary"
            >
              {tool}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
