"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { projects, type Project } from "@/data/projects";
import { projectLoc } from "@/data/project-loc";
import { ArrowUpRight } from "./icons";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Bars per project; phones show only the middle one. */
const BARS_PER = 3;
/** Bars on either side that rise with the cursor. */
const SPREAD = 3.2;
/** How far the selected project's bars lift and how much accent they take. */
const ACTIVE_LIFT = 0.16;
const ACTIVE_TINT = 0.85;
/** Cap on the cursor lift, so a hovered bar never hits the ceiling. */
const CURSOR_LIFT = 0.55;
/** Within a project, the three bars wobble slightly around its true size. */
const SHAPE = [0.84, 1, 0.9];

const LANG_SLOTS = ["TypeScript", "Python", "JavaScript", "CSS"] as const;
const langVar = (name: string) =>
  `var(--lang-${LANG_SLOTS.includes(name as never) ? name.toLowerCase() : "other"})`;
const full = (n: number) => n.toLocaleString("en-US");

/** Rest gray blends into the accent as a bar lifts. */
const colorAt = (t: number) =>
  `color-mix(in oklab, var(--accent) ${Math.round(t * 100)}%, var(--wave-rest))`;

/** Oldest first, so the waveform reads as a timeline. Stable within a year. */
const timeline = projects
  .map((p, i) => ({ p, i }))
  .sort((a, b) => (a.p.year ?? 0) - (b.p.year ?? 0) || a.i - b.i)
  .map(({ p }) => p);

const maxLoc = Math.max(...timeline.map((p) => projectLoc[p.id]?.loc ?? 0));

// Resting waveform. Height follows the square root of lines of code, so a
// 50-line notebook still shows beside a 30,000-line app.
const baseline = timeline.flatMap((p, j) => {
  const loc = projectLoc[p.id]?.loc ?? 0;
  const size = 0.1 + 0.8 * Math.sqrt(loc / maxLoc);
  return SHAPE.map((s, k) => {
    const wobble = 1 + 0.04 * Math.sin(j * 2.1 + k * 1.7);
    return Math.round(Math.min(0.95, Math.max(0.06, size * s * wobble)) * 1000) / 1000;
  });
});
const BAR_COUNT = baseline.length;

/** Where each year starts along the timeline, for dividers and labels. */
const yearMarks = timeline.reduce<{ year: number; at: number }[]>((marks, p, j) => {
  if (p.year && p.year !== marks.at(-1)?.year) marks.push({ year: p.year, at: j });
  return marks;
}, []);

export function ProjectWave() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const colRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeRef = useRef(timeline.length - 1);
  const repaintRef = useRef<() => void>(() => undefined);
  const [active, setActive] = useState(timeline.length - 1);

  const totals = useMemo(() => {
    const counted = timeline.filter((p) => projectLoc[p.id]);
    return {
      lines: counted.reduce((s, p) => s + projectLoc[p.id].loc, 0),
      codebases: counted.length,
    };
  }, []);

  const select = (index: number) => {
    const next = Math.max(0, Math.min(timeline.length - 1, index));
    activeRef.current = next;
    setActive(next);
    repaintRef.current();
  };

  // Deep links (#project-<id>), e.g. from the quick-jump list, select that project.
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(/^#project-(.+)$/);
      const index = match ? timeline.findIndex((p) => p.id === match[1]) : -1;
      if (index >= 0) {
        activeRef.current = index;
        setActive(index);
        repaintRef.current();
      }
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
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
    // The waveform rises left to right on first paint.
    const introStart = performance.now();
    let introDone = reduced.matches;

    const paint = (now: number) => {
      currentX += (targetX - currentX) * (reduced.matches ? 1 : 0.18);
      strength += (targetStrength - strength) * (reduced.matches ? 1 : 0.12);

      let introPending = false;
      for (let i = 0; i < BAR_COUNT; i++) {
        const bar = barRefs.current[i];
        if (!bar) continue;
        const d = i - currentX;
        const cursor = Math.exp(-(d * d) / (2 * SPREAD * SPREAD)) * strength;
        const isActive = Math.floor(i / BARS_PER) === activeRef.current;
        const lift = Math.max(isActive ? ACTIVE_LIFT : 0, cursor * CURSOR_LIFT);
        const tint = Math.max(isActive ? ACTIVE_TINT : 0, cursor * 0.6);
        let h = baseline[i] + (1 - baseline[i]) * lift;
        if (!introDone) {
          const t = Math.min(1, Math.max(0, (now - introStart - i * 7) / 520));
          if (t < 1) introPending = true;
          h *= 1 - Math.pow(1 - t, 3);
        }
        bar.style.transform = `scaleY(${h})`;
        bar.style.backgroundColor = colorAt(tint);
      }
      if (!introPending) introDone = true;

      const settled =
        introDone &&
        Math.abs(targetX - currentX) < 0.01 &&
        Math.abs(targetStrength - strength) < 0.005;
      if (settled) {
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
      if (targetStrength === 0) currentX = x; // enter at the cursor, don't sweep in from 0
      targetX = x;
      targetStrength = reduced.matches ? 0 : 1;
      const next = Math.max(0, Math.min(timeline.length - 1, Math.floor(x / BARS_PER)));
      if (next !== activeRef.current) {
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
    wrap.addEventListener("pointerdown", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("pointercancel", onLeave);
    kick();
    return () => {
      cancelAnimationFrame(frame);
      repaintRef.current = () => undefined;
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerdown", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    let next: number | null = null;
    if (step) next = (active + step + timeline.length) % timeline.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = timeline.length - 1;
    if (next === null) return;
    event.preventDefault();
    select(next);
    colRefs.current[next]?.focus();
  }

  const project = timeline[active];
  const first = timeline[0].year;
  const last = timeline.at(-1)?.year;

  return (
    <figure className="pt-5">
      <div className="mb-3 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted">
        <span>{first}</span>
        <span className="relative h-px flex-1 bg-border" aria-hidden="true">
          <span className="absolute -right-px -top-[3px] size-2 rotate-45 border-r border-t border-muted" />
        </span>
        <span>{last}</span>
      </div>

      <div ref={wrapRef} className="relative cursor-crosshair touch-pan-y select-none">
        <div
          aria-hidden="true"
          className="flex h-24 items-center justify-between gap-[2px] sm:h-28"
        >
          {baseline.map((h, i) => (
            <span
              key={i}
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              className={`h-full flex-1 rounded-full will-change-transform ${
                i % BARS_PER === 1 ? "" : "hidden sm:block"
              }`}
              style={{ transform: "scaleY(0)", backgroundColor: colorAt(0) }}
            />
          ))}
        </div>

        {/* One invisible column per project: the click, focus, and keyboard targets. */}
        <div
          role="radiogroup"
          aria-label="Projects over time, sized by lines of code"
          onKeyDown={onKeyDown}
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${timeline.length}, minmax(0, 1fr))` }}
        >
          {timeline.map((p, j) => {
            const loc = projectLoc[p.id]?.loc;
            const startsYear = j > 0 && yearMarks.some((m) => m.at === j);
            return (
              <button
                key={p.id}
                ref={(el) => {
                  colRefs.current[j] = el;
                }}
                type="button"
                role="radio"
                aria-checked={j === active}
                aria-label={`${p.name}, ${p.year ?? ""}, ${
                  loc ? `${full(loc)} lines of code` : "not counted"
                }`}
                tabIndex={j === active ? 0 : -1}
                onClick={() => select(j)}
                onFocus={() => select(j)}
                className={`cursor-crosshair outline-none focus-visible:rounded-sm focus-visible:ring-1 focus-visible:ring-accent ${
                  startsYear ? "border-l border-border" : ""
                }`}
              />
            );
          })}
        </div>
      </div>

      <div className="relative mt-2 h-4 font-mono text-[10px] text-muted tabular-nums" aria-hidden="true">
        {/* The first year is already named at the start of the timeline. */}
        {yearMarks.slice(1).map((m) => (
          <span
            key={m.year}
            className="absolute"
            style={{ left: `${(m.at / timeline.length) * 100}%` }}
          >
            {m.year}
          </span>
        ))}
        <span className="absolute right-0 hidden sm:inline">height ∝ √ lines</span>
      </div>

      <p className="mt-1 font-mono text-[11px] text-muted">
        {full(totals.lines)} lines across {totals.codebases} codebases
        <span className="hidden sm:inline"> · point or focus to inspect</span>
      </p>

      <ProjectCaption key={project.id} project={project} index={active} />
    </figure>
  );
}

function ProjectCaption({ project, index }: { project: Project; index: number }) {
  const loc = projectLoc[project.id];
  const primary = project.live ?? project.repo;
  return (
    <figcaption
      aria-live="polite"
      className="mt-4 grid gap-3 rounded-lg border border-border bg-surface px-4 py-3 sm:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,0.85fr)]"
    >
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
          {String(index + 1).padStart(2, "0")} / {project.year} · {project.domain}
        </p>
        <p className="mt-1 font-medium text-primary">
          {primary ? (
            <a
              href={primary}
              {...external}
              className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-secondary"
            >
              {project.name}
            </a>
          ) : (
            project.name
          )}
        </p>
        <p className="mt-0.5 text-sm leading-5 text-secondary">{project.summary}</p>
      </div>

      <div className="min-w-0 border-t border-border pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
          Lines of code
        </p>
        {loc ? (
          <>
            <p className="mt-0.5 text-lg font-semibold text-primary">{full(loc.loc)}</p>
            <LanguageMix loc={loc.loc} languages={loc.languages} />
          </>
        ) : (
          <p className="mt-0.5 text-sm text-secondary">Not counted</p>
        )}
      </div>

      <div className="min-w-0 border-t border-border pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Built with</p>
        <p className="mt-0.5 text-sm leading-5 text-primary">{project.stack.join(", ")}</p>
        {project.team ? (
          <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted">
            Team project
          </p>
        ) : null}
        <ul className="mt-1.5 flex gap-x-3 text-sm">
          {project.live ? (
            <li>
              <CaptionLink href={project.live}>Live</CaptionLink>
            </li>
          ) : null}
          {project.repo ? (
            <li>
              <CaptionLink href={project.repo}>Code</CaptionLink>
            </li>
          ) : null}
        </ul>
      </div>
    </figcaption>
  );
}

/** Thin segmented bar of the language split, labelled with names and shares. */
export function LanguageMix({
  loc,
  languages,
}: {
  loc: number;
  languages: Record<string, number>;
}) {
  const parts: { name: string; lines: number; folded?: string[] }[] = [];
  const other: string[] = [];
  let otherLines = 0;
  for (const slot of LANG_SLOTS) {
    if (languages[slot]) parts.push({ name: slot, lines: languages[slot] });
  }
  for (const [name, lines] of Object.entries(languages)) {
    if (!LANG_SLOTS.includes(name as never)) {
      other.push(name);
      otherLines += lines;
    }
  }
  if (otherLines) parts.push({ name: "Other", lines: otherLines, folded: other });
  const pct = (n: number) => {
    const v = (n / loc) * 100;
    return v < 1 ? "<1%" : `${Math.round(v)}%`;
  };
  // The two biggest parts get a label; the rest stay in the accessible name.
  const labelled = [...parts].sort((a, b) => b.lines - a.lines).slice(0, 2);

  return (
    <div className="mt-1.5 space-y-1.5">
      <div
        role="img"
        aria-label={`Language split: ${parts.map((p) => `${p.folded?.length === 1 ? p.folded[0] : p.name} ${pct(p.lines)}`).join(", ")}`}
        className="flex h-1.5 gap-[2px] overflow-hidden rounded-full"
      >
        {parts.map((p) => (
          <span
            key={p.name}
            className="block h-full"
            style={{ flexGrow: p.lines, backgroundColor: langVar(p.name) }}
          />
        ))}
      </div>
      <ul aria-hidden="true" className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-secondary">
        {labelled.map((p) => (
          <li key={p.name} className="flex items-center gap-1" title={p.folded?.join(", ")}>
            <span className="size-1.5 rounded-full" style={{ backgroundColor: langVar(p.name) }} />
            {p.folded?.length === 1 ? p.folded[0] : p.name}
            <span className="text-muted tabular-nums">{pct(p.lines)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CaptionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      {...external}
      className="inline-flex items-center gap-1 text-primary underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary"
    >
      {children}
      <ArrowUpRight className="size-3 text-muted" />
    </a>
  );
}
