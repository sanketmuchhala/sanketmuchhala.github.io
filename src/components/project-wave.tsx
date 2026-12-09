"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { projectCategories, projects, type Project } from "@/data/projects";
import { projectLoc } from "@/data/project-loc";
import { ArrowUpRight } from "./icons";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Bars on either side that rise with the cursor. */
const SPREAD = 1.3;
/** How far the selected bar lifts; the cursor lift is capped below the ceiling. */
const ACTIVE_LIFT = 0.12;
const CURSOR_LIFT = 0.45;
/** Resting bars are faded; they reach full color as they lift. */
const REST_OPACITY = 0.38;
/** How quickly the bump follows the cursor (1 = instantly). */
const FOLLOW = 0.4;

const LANG_SLOTS = ["TypeScript", "Python", "JavaScript", "CSS"] as const;
const langVar = (name: string) =>
  `var(--lang-${LANG_SLOTS.includes(name as never) ? name.toLowerCase() : "other"})`;
const full = (n: number) => n.toLocaleString("en-US");

type LangPart = { name: string; label: string; lines: number };

/** Four fixed language slots in a fixed order, everything else folded into Other. */
function languageParts(languages: Record<string, number>): LangPart[] {
  const parts: LangPart[] = [];
  for (const slot of LANG_SLOTS) {
    if (languages[slot]) parts.push({ name: slot, label: slot, lines: languages[slot] });
  }
  const rest = Object.entries(languages).filter(([n]) => !LANG_SLOTS.includes(n as never));
  if (rest.length) {
    parts.push({
      name: "Other",
      label: rest.length === 1 ? rest[0][0] : "Other",
      lines: rest.reduce((s, [, l]) => s + l, 0),
    });
  }
  return parts;
}

const pctOf = (n: number, total: number) => {
  const v = (n / total) * 100;
  return v < 1 ? "<1%" : `${Math.round(v)}%`;
};

/** Oldest first, so the waveform reads as a timeline. Stable within a year. */
const timeline = projects
  .map((p, i) => ({ p, i }))
  .sort((a, b) => (a.p.year ?? 0) - (b.p.year ?? 0) || a.i - b.i)
  .map(({ p }) => p);

const maxLoc = Math.max(...timeline.map((p) => projectLoc[p.id]?.loc ?? 0));

// Resting waveform, one bar per project. Height follows the square root of
// lines of code, so a 50-line notebook still shows beside a 30,000-line app.
const baseline = timeline.map((p) => {
  const loc = projectLoc[p.id]?.loc ?? 0;
  return Math.round((0.1 + 0.8 * Math.sqrt(loc / maxLoc)) * 1000) / 1000;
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
  const pinnedRef = useRef(false);
  const repaintRef = useRef<() => void>(() => undefined);
  const [active, setActive] = useState(timeline.length - 1);
  // A clicked project is pinned: its details stay open and hover stops switching.
  const [pinned, setPinned] = useState(false);

  const totals = useMemo(() => {
    const counted = timeline.filter((p) => projectLoc[p.id]);
    return {
      lines: counted.reduce((s, p) => s + projectLoc[p.id].loc, 0),
      codebases: counted.length,
    };
  }, []);

  const select = (index: number, pin: boolean) => {
    const next = Math.max(0, Math.min(timeline.length - 1, index));
    activeRef.current = next;
    pinnedRef.current = pin;
    setActive(next);
    setPinned(pin);
    repaintRef.current();
  };

  // Deep links (#project-<id>), e.g. from the quick-jump list, open that project.
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(/^#project-(.+)$/);
      const index = match ? timeline.findIndex((p) => p.id === match[1]) : -1;
      if (index < 0) return;
      activeRef.current = index;
      pinnedRef.current = true;
      setActive(index);
      setPinned(true);
      repaintRef.current();
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  // Esc closes the details wherever focus is.
  useEffect(() => {
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || !pinnedRef.current) return;
      if (document.querySelector("dialog[open]")) return; // the jump list owns Esc
      pinnedRef.current = false;
      setPinned(false);
      repaintRef.current();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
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
      currentX += (targetX - currentX) * (reduced.matches ? 1 : FOLLOW);
      strength += (targetStrength - strength) * (reduced.matches ? 1 : 0.14);

      let introPending = false;
      for (let i = 0; i < BAR_COUNT; i++) {
        const bar = barRefs.current[i];
        if (!bar) continue;
        const d = i - currentX;
        const cursor = Math.exp(-(d * d) / (2 * SPREAD * SPREAD)) * strength;
        const isActive = i === activeRef.current;
        const lift = Math.max(isActive ? ACTIVE_LIFT : 0, cursor * CURSOR_LIFT);
        const glow = Math.max(isActive ? 1 : 0, cursor);
        let h = baseline[i] + (1 - baseline[i]) * lift;
        if (!introDone) {
          const t = Math.min(1, Math.max(0, (now - introStart - i * 18) / 520));
          if (t < 1) introPending = true;
          h *= 1 - Math.pow(1 - t, 3);
        }
        bar.style.transform = `scaleY(${h})`;
        bar.style.opacity = String(REST_OPACITY + (1 - REST_OPACITY) * glow);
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

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    let next: number | null = null;
    if (step) next = (active + step + timeline.length) % timeline.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = timeline.length - 1;
    if (next === null) return;
    event.preventDefault();
    select(next, pinned);
    colRefs.current[next]?.focus();
  }

  const project = timeline[active];
  const loc = projectLoc[project.id];
  const parts = loc ? languageParts(loc.languages) : [];
  const anchor = ((active + 0.5) / BAR_COUNT) * 100;

  return (
    <figure className="pt-5" onKeyDown={onKeyDown}>
      <div className="mb-2 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted">
        <span>{timeline[0].year}</span>
        <span className="relative h-px flex-1 bg-border" aria-hidden="true">
          <span className="absolute -right-px -top-[3px] size-2 rotate-45 border-r border-t border-muted" />
        </span>
        <span>{timeline.at(-1)?.year}</span>
      </div>

      {/* The active bar's size and language split, riding above it. Shifting
          the label by its own anchor share keeps it inside the frame. */}
      <div className="relative h-5" aria-hidden="true">
        <p
          className="absolute top-0 flex items-center gap-2 whitespace-nowrap font-mono text-[11px] text-secondary transition-[left,transform] duration-200 ease-out"
          style={{ left: `${anchor}%`, transform: `translateX(-${anchor}%)` }}
        >
          <span className="font-semibold text-primary">
            {loc ? `${full(loc.loc)} lines` : "Not counted"}
          </span>
          {[...parts]
            .sort((a, b) => b.lines - a.lines)
            .slice(0, 2)
            .map((p) => (
              <span key={p.name} className="flex items-center gap-1">
                <span className="size-1.5" style={{ backgroundColor: langVar(p.name) }} />
                {p.label}
                <span className="text-muted tabular-nums">{pctOf(p.lines, loc!.loc)}</span>
              </span>
            ))}
        </p>
      </div>

      <div ref={wrapRef} className="relative cursor-crosshair touch-pan-y select-none">
        <div aria-hidden="true" className="flex h-24 items-center sm:h-28">
          {timeline.map((p, i) => {
            const pl = projectLoc[p.id];
            const segs = pl ? languageParts(pl.languages) : [];
            return (
              <span key={p.id} className="flex h-full flex-1 justify-center">
                {/* One bar per project: stacked by language share, pointed at both ends. */}
                <span
                  ref={(el) => {
                    barRefs.current[i] = el;
                  }}
                  className="wave-bar flex h-full w-[min(7px,55%)] flex-col will-change-transform"
                  style={{ transform: "scaleY(0)", opacity: REST_OPACITY }}
                >
                  {segs.length ? (
                    segs.map((s) => (
                      <span
                        key={s.name}
                        className="block w-full"
                        style={{ flexGrow: s.lines, backgroundColor: langVar(s.name) }}
                      />
                    ))
                  ) : (
                    <span className="block w-full flex-1 bg-[var(--wave-rest)]" />
                  )}
                </span>
              </span>
            );
          })}
        </div>

        {/* One invisible column per project: the click, focus, and keyboard targets. */}
        <div
          role="radiogroup"
          aria-label="Projects over time, sized by lines of code"
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${BAR_COUNT}, minmax(0, 1fr))` }}
        >
          {timeline.map((p, j) => {
            const pl = projectLoc[p.id];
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
                  pl ? `${full(pl.loc)} lines of code` : "not counted"
                }`}
                tabIndex={j === active ? 0 : -1}
                onClick={() => select(j, !(pinned && j === active))}
                className={`cursor-pointer outline-none focus-visible:rounded-sm focus-visible:ring-1 focus-visible:ring-accent ${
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
          <span key={m.year} className="absolute" style={{ left: `${(m.at / BAR_COUNT) * 100}%` }}>
            {m.year}
          </span>
        ))}
        <span className="absolute right-0 hidden sm:inline">height ∝ √ lines · color = language</span>
      </div>

      <p className="mt-1 font-mono text-[11px] text-muted">
        {full(totals.lines)} lines across {totals.codebases} codebases
        <span className="hidden sm:inline">
          {pinned ? " · esc to go back" : " · click a bar for details"}
        </span>
      </p>

      <ProjectCaption
        key={`${project.id}-${pinned}`}
        project={project}
        index={active}
        pinned={pinned}
        onToggle={() => select(active, !pinned)}
      />
    </figure>
  );
}

const eyebrow = "font-mono text-[10px] uppercase tracking-widest text-muted";
const column = "min-w-0 border-t border-border pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0";

/** Preview on hover, details once pinned; both fill the same fixed box. */
function ProjectCaption({
  project,
  index,
  pinned,
  onToggle,
}: {
  project: Project;
  index: number;
  pinned: boolean;
  onToggle: () => void;
}) {
  const loc = projectLoc[project.id];
  const parts = loc ? languageParts(loc.languages).sort((a, b) => b.lines - a.lines) : [];
  const category = projectCategories.find((c) => c.id === project.category)?.label;
  const primary = project.live ?? project.repo;

  const title = (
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
  );

  return (
    <figcaption
      aria-live="polite"
      className="page-enter mt-4 grid gap-3 rounded-lg border border-border bg-surface px-4 py-3 sm:h-44 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
    >
      <div className="min-w-0 overflow-hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className={eyebrow}>
            {String(index + 1).padStart(2, "0")} / {project.year} · {project.domain}
          </p>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={pinned}
            className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-secondary transition-colors hover:text-primary"
          >
            {pinned ? "Close ×" : "Details +"}
          </button>
        </div>
        {title}
        {pinned ? (
          <>
            <p className="mt-1 text-sm leading-5 text-secondary">{project.highlight}</p>
            <p className="mt-2 font-mono text-[11px] leading-5 text-muted">
              {project.stack.join(" · ")}
            </p>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm leading-5 text-secondary">{project.summary}</p>
            <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-muted">{project.highlight}</p>
          </>
        )}
      </div>

      {pinned ? (
        <div className={column}>
          <p className={eyebrow}>Languages</p>
          {loc ? (
            <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-secondary">
              {parts.slice(0, 4).map((p) => (
                <li key={p.name} className="flex items-center gap-1.5">
                  <span className="size-1.5 shrink-0" style={{ backgroundColor: langVar(p.name) }} />
                  <span className="truncate">{p.label}</span>
                  <span className="ml-auto tabular-nums text-muted">
                    {full(p.lines)} · {pctOf(p.lines, loc.loc)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-secondary">Not counted</p>
          )}
          <p className="mt-2 text-xs leading-5 text-muted">
            {[category, project.team ? "Team project" : null].filter(Boolean).join(" · ")}
          </p>
          <ul className="mt-1 flex gap-x-3 text-sm">
            {project.live ? (
              <li>
                <CaptionLink href={project.live}>Live</CaptionLink>
              </li>
            ) : null}
            {project.repo ? (
              <li>
                <CaptionLink href={project.repo}>Code</CaptionLink>
              </li>
            ) : (
              <li className="text-xs leading-5 text-muted">Private repo</li>
            )}
          </ul>
        </div>
      ) : (
        <div className={column}>
          <p className={eyebrow}>Built with</p>
          <p className="mt-1 text-sm leading-5 text-primary">{project.stack.join(", ")}</p>
          {project.team ? <p className={`mt-1.5 ${eyebrow}`}>Team project</p> : null}
        </div>
      )}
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
  const parts = languageParts(languages);
  // The two biggest parts get a label; the rest stay in the accessible name.
  const labelled = [...parts].sort((a, b) => b.lines - a.lines).slice(0, 2);
  return (
    <div className="mt-1.5 space-y-1.5">
      <div
        role="img"
        aria-label={`Language split: ${parts.map((p) => `${p.label} ${pctOf(p.lines, loc)}`).join(", ")}`}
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
          <li key={p.name} className="flex items-center gap-1">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: langVar(p.name) }} />
            {p.label}
            <span className="text-muted tabular-nums">{pctOf(p.lines, loc)}</span>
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
