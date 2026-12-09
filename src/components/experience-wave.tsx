"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { timelineEntries, type TimelineEntry } from "@/data/experience";
import { certifications, type Certification } from "@/data/certifications";
import { ArrowUpRight } from "./icons";
import { ExperienceGraph } from "./experience-graph";

/** Bars on either side that rise with the cursor. */
const SPREAD = 2.2;
const ACTIVE_LIFT = 0.12;
const CURSOR_LIFT = 0.4;
const REST_OPACITY = 0.38;
const FOLLOW = 0.4;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const trackColor = { education: "var(--lang-typescript)", work: "var(--accent)" } as const;

/** Months since year 0, so ranges compare as plain numbers. */
const toIndex = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
};
const label = (i: number) => `${MONTHS[i % 12]} ${Math.floor(i / 12)}`;

/** "Present" means the month the site was built (see next.config.ts). */
const nowIndex = toIndex(process.env.BUILD_MONTH ?? "2026-12");
const firstIndex = Math.min(...timelineEntries.map((e) => toIndex(e.start)));
const endOf = (e: TimelineEntry) => (e.end ? toIndex(e.end) : nowIndex);

/** One slot per month, oldest first. */
const months = Array.from({ length: nowIndex - firstIndex + 1 }, (_, k) => firstIndex + k);
const BAR_COUNT = months.length;

const activeAt = (m: number) => timelineEntries.filter((e) => toIndex(e.start) <= m && m <= endOf(e));

/** Each entry swells and tapers like a single breath, so the timeline reads as a wave. */
function hump(e: TimelineEntry | undefined, m: number) {
  if (!e) return 0;
  const start = toIndex(e.start);
  const len = endOf(e) - start + 1;
  const t = (m - start + 0.5) / len;
  // Ongoing roles stay open on the right instead of tapering to a close.
  const shape = e.end ? Math.sin(Math.PI * t) : Math.sin((Math.PI / 2) * Math.min(1, t * 2));
  return 0.22 + 0.68 * Math.pow(Math.max(0, shape), 0.6);
}

/** Resting height of each month's two halves: education above, work below. */
const baseline = months.map((m) => {
  const on = activeAt(m);
  return {
    up: hump(on.find((e) => e.track === "education"), m),
    down: hump(on.find((e) => e.track === "work"), m),
  };
});

/** Where each year starts along the timeline. */
const yearMarks = months
  .map((m, at) => ({ year: Math.floor(m / 12), at, jan: m % 12 === 0 }))
  .filter((x) => x.jan);

/** Certifications carry only a year; they sit mid-year on the timeline. */
const certMarks = certifications
  .map((c) => ({ c, at: c.year * 12 + 5 - firstIndex }))
  .filter((x) => x.at >= 0 && x.at < BAR_COUNT);

const period = (e: TimelineEntry) =>
  `${label(toIndex(e.start))} – ${e.end ? label(toIndex(e.end)) : "Present"}`;

export function ExperienceWave() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const upRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const downRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const colRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeRef = useRef(BAR_COUNT - 1);
  const pinnedRef = useRef(false);
  const repaintRef = useRef<() => void>(() => undefined);
  const [active, setActive] = useState(BAR_COUNT - 1);
  const [pinned, setPinned] = useState(false);

  const select = (index: number, pin: boolean) => {
    const next = Math.max(0, Math.min(BAR_COUNT - 1, index));
    activeRef.current = next;
    pinnedRef.current = pin;
    setActive(next);
    setPinned(pin);
    repaintRef.current();
  };

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || !pinnedRef.current) return;
      if (document.querySelector("dialog[open]")) return;
      pinnedRef.current = false;
      setPinned(false);
      repaintRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let targetX = 0;
    let currentX = 0;
    let targetStrength = 0;
    let strength = 0;
    let frame = 0;
    let running = false;
    const introStart = performance.now();
    let introDone = reduced.matches;

    const paint = (t: number) => {
      currentX += (targetX - currentX) * (reduced.matches ? 1 : FOLLOW);
      strength += (targetStrength - strength) * (reduced.matches ? 1 : 0.14);
      let introPending = false;
      for (let i = 0; i < BAR_COUNT; i++) {
        const d = i - currentX;
        const cursor = Math.exp(-(d * d) / (2 * SPREAD * SPREAD)) * strength;
        const isActive = i === activeRef.current;
        const lift = Math.max(isActive ? ACTIVE_LIFT : 0, cursor * CURSOR_LIFT);
        const glow = String(REST_OPACITY + (1 - REST_OPACITY) * Math.max(isActive ? 1 : 0, cursor));
        let grow = 1;
        if (!introDone) {
          const p = Math.min(1, Math.max(0, (t - introStart - i * 5) / 520));
          if (p < 1) introPending = true;
          grow = 1 - Math.pow(1 - p, 3);
        }
        const { up, down } = baseline[i];
        const u = upRefs.current[i];
        const w = downRefs.current[i];
        // Empty halves stay empty; only months with something in them rise.
        if (u) {
          u.style.setProperty("--s", String((up ? up + (1 - up) * lift : 0) * grow));
          u.style.opacity = glow;
        }
        if (w) {
          w.style.setProperty("--s", String((down ? down + (1 - down) * lift : 0) * grow));
          w.style.opacity = glow;
        }
      }
      if (!introPending) introDone = true;
      if (
        introDone &&
        Math.abs(targetX - currentX) < 0.01 &&
        Math.abs(targetStrength - strength) < 0.005
      ) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(paint);
    };
    const kick = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(paint);
    };
    repaintRef.current = kick;

    const onMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * BAR_COUNT - 0.5;
      if (targetStrength === 0) currentX = x;
      targetX = x;
      targetStrength = reduced.matches ? 0 : 1;
      const next = Math.max(0, Math.min(BAR_COUNT - 1, Math.round(x)));
      if (!pinnedRef.current && next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
      }
      kick();
    };
    const onLeave = () => {
      targetStrength = 0;
      kick();
    };
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("pointercancel", onLeave);
    kick();
    return () => {
      cancelAnimationFrame(frame);
      repaintRef.current = () => undefined;
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  function onRadioKeys(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    let next: number | null = null;
    if (step) next = (active + step + BAR_COUNT) % BAR_COUNT;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = BAR_COUNT - 1;
    if (next === null) return;
    event.preventDefault();
    select(next, pinned);
    colRefs.current[next]?.focus();
  }

  const month = months[active];
  const current = activeAt(month).sort((a) => (a.track === "work" ? -1 : 1));
  const certsThatYear = certifications.filter((c) => c.year === Math.floor(month / 12));
  const anchor = ((active + 0.5) / BAR_COUNT) * 100;

  return (
    <figure className="flex min-h-0 flex-1 flex-col pt-5">
      <div className="mb-2 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted">
        <span>{Math.floor(firstIndex / 12)}</span>
        <span className="relative h-px flex-1 bg-border" aria-hidden="true">
          <span className="absolute -right-px -top-[3px] size-2 rotate-45 border-r border-t border-muted" />
        </span>
        <span>Now</span>
      </div>

      {/* The hovered month, riding above its bar. */}
      <div className="relative h-5" aria-hidden="true">
        <p
          className="absolute top-0 whitespace-nowrap font-mono text-[11px] font-semibold text-primary transition-[left,transform] duration-200 ease-out"
          style={{ left: `${anchor}%`, transform: `translateX(-${anchor}%)` }}
        >
          {label(month)}
        </p>
      </div>

      <div ref={wrapRef} className="relative cursor-crosshair touch-pan-y select-none">
        <div aria-hidden="true" className="flex h-28 sm:h-[calc(var(--figure-h)-19rem)] sm:min-h-24">
          {months.map((m, i) => (
            <span key={m} className="flex h-full flex-1 flex-col items-center">
              <span className="flex w-full flex-1 items-end justify-center">
                <span
                  ref={(el) => {
                    upRefs.current[i] = el;
                  }}
                  className="tl-bar tl-up block h-full w-[min(5px,60%)] will-change-transform"
                  style={{ backgroundColor: trackColor.education, opacity: REST_OPACITY }}
                />
              </span>
              <span className="h-px w-full bg-border" />
              <span className="flex w-full flex-1 items-start justify-center">
                <span
                  ref={(el) => {
                    downRefs.current[i] = el;
                  }}
                  className="tl-bar tl-down block h-full w-[min(5px,60%)] will-change-transform"
                  style={{ backgroundColor: trackColor.work, opacity: REST_OPACITY }}
                />
              </span>
            </span>
          ))}
        </div>

        {/* Certifications, as small diamonds on the center line. */}
        {certMarks.map(({ c, at }, k) => (
          <span
            key={c.name}
            aria-hidden="true"
            title={c.name}
            className="pointer-events-none absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-primary bg-surface"
            style={{ left: `calc(${((at + 0.5) / BAR_COUNT) * 100}% + ${k % 3 === 0 ? 0 : (k % 3) * 4}px)` }}
          />
        ))}

        {/* One invisible slot per month: the click, focus, and keyboard targets. */}
        <div
          role="radiogroup"
          aria-label="Experience and education by month"
          onKeyDown={onRadioKeys}
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${BAR_COUNT}, minmax(0, 1fr))` }}
        >
          {months.map((m, j) => {
            const on = activeAt(m);
            return (
              <button
                key={m}
                ref={(el) => {
                  colRefs.current[j] = el;
                }}
                type="button"
                role="radio"
                aria-checked={j === active}
                aria-label={`${label(m)}: ${on.length ? on.map((e) => `${e.title}, ${e.org}`).join("; ") : "nothing listed"}`}
                tabIndex={j === active ? 0 : -1}
                onClick={() => select(j, !(pinned && j === active))}
                className={`outline-none focus-visible:rounded-sm focus-visible:ring-1 focus-visible:ring-accent ${
                  j > 0 && m % 12 === 0 ? "border-l border-border/60" : ""
                }`}
              />
            );
          })}
        </div>
      </div>

      <div className="relative mt-2 h-4 font-mono text-[10px] text-muted tabular-nums" aria-hidden="true">
        {yearMarks.map((y) => (
          <span key={y.year} className="absolute" style={{ left: `${(y.at / BAR_COUNT) * 100}%` }}>
            ’{String(y.year).slice(2)}
          </span>
        ))}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-muted">
        <Key color={trackColor.education}>education ↑</Key>
        <Key color={trackColor.work}>work ↓</Key>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rotate-45 border border-primary" />
          certification
        </span>
        <span className="hidden sm:inline">{pinned ? "· esc to unpin" : "· click to pin a month"}</span>
      </p>

      <ExperienceGraph />

      <Caption key={month} entries={current} certs={certsThatYear} />
    </figure>
  );
}

function Key({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-1.5" style={{ backgroundColor: color }} />
      {children}
    </span>
  );
}

const eyebrow = "font-mono text-[10px] uppercase tracking-widest text-muted";

/** What was going on in the chosen month. */
function Caption({ entries, certs }: { entries: TimelineEntry[]; certs: Certification[] }) {
  return (
    <figcaption
      aria-live="polite"
      className="page-enter mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface px-4 py-3"
    >
      {entries.length === 0 ? (
        <p className="text-sm text-muted">Between chapters.</p>
      ) : (
        <div className={`grid gap-4 ${entries.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {entries.map((e) => (
            <div key={e.id} className="min-w-0">
              <p className={`${eyebrow} flex items-center gap-1.5`}>
                <span className="size-1.5" style={{ backgroundColor: trackColor[e.track] }} />
                {e.track} · {period(e)}
              </p>
              <p className="mt-1 font-medium text-primary">{e.title}</p>
              <p className="text-sm text-secondary">
                {e.org} · {e.place}
              </p>
              <ul className="mt-2 space-y-1 text-sm leading-5 text-muted">
                {e.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden="true">–</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              {e.stack ? (
                <ul className="mt-2 flex flex-wrap gap-1">
                  {e.stack.map((s) => (
                    <li key={s} className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-secondary">
                      {s}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      )}
      {certs.length ? (
        <div className="mt-3 border-t border-border pt-2">
          <p className={eyebrow}>Certified that year</p>
          <ul className="mt-1 space-y-0.5 text-sm">
            {certs.map((c) => (
              <li key={c.name}>
                {c.href ? (
                  <a
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline decoration-border underline-offset-4 hover:decoration-secondary"
                  >
                    {c.name}
                    <ArrowUpRight className="size-3 text-muted" />
                  </a>
                ) : (
                  <span className="text-primary">{c.name}</span>
                )}
                <span className="text-muted"> · {c.issuer}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </figcaption>
  );
}
