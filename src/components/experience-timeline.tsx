"use client";

import { useState } from "react";
import { timelineEntries, type TimelineEntry } from "@/data/experience";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const trackColor = { education: "var(--lang-typescript)", work: "var(--accent)" } as const;

/** "YYYY-MM" -> fractional year. */
const toYearFloat = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y + (m - 1) / 12;
};

const label = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

const period = (e: TimelineEntry) => `${label(e.start)} — ${e.end ? label(e.end) : "Present"}`;

/** Fixed nine-year window, Jan 2018 – Jan 2027; ongoing bars run to the edge. */
const START = Math.floor(Math.min(...timelineEntries.map((e) => toYearFloat(e.start))));
const END = START + 9;
const YEAR_COUNT = END - START;

const pct = (yearFloat: number) => ((yearFloat - START) / YEAR_COUNT) * 100;

const trackGrid = {
  backgroundImage: `repeating-linear-gradient(to right, var(--color-border) 0, var(--color-border) 1px, transparent 1px, transparent calc(100% / ${YEAR_COUNT}))`,
};

const eyebrow = "font-mono text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums";

/**
 * One visual: a thin gantt of every stint. Clicking a bar (its whole row)
 * shows that stint's story underneath; the chart stays put while the
 * details scroll.
 */
export function ExperienceTimeline() {
  const [selectedId, setSelectedId] = useState("progressive");
  const selected = timelineEntries.find((e) => e.id === selectedId) ?? timelineEntries[0];
  const entries = [...timelineEntries].reverse();

  return (
    <div className="mt-5 flex min-h-0 flex-1 flex-col">
      {/* Year ticks, aligned with the tracks below. */}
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
                    isSelected
                      ? "outline-1 outline-offset-[3px] outline-[var(--text-primary)]"
                      : ""
                  }`}
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                    backgroundColor: trackColor[entry.track],
                  }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* The selected stint's story. */}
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
        {selected.points.length > 0 ? (
          <ul className="mt-4 max-w-xl space-y-2">
            {selected.points.map((point) => (
              <li
                key={point}
                className="relative pl-4 text-[15px] leading-relaxed text-secondary before:absolute before:left-0 before:text-muted before:content-['–']"
              >
                {point}
              </li>
            ))}
          </ul>
        ) : null}
        {selected.stack ? (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {selected.stack.map((tool) => (
              <li
                key={tool}
                className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-secondary"
              >
                {tool}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
