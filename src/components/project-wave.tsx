"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
  ViewTransition,
  type KeyboardEvent,
} from "react";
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

/** Everything the wave derives from its project list. */
function waveData(items: Project[]) {
  /** Oldest first, so the waveform reads as a timeline. Stable within a year. */
  const timeline = items
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.year ?? 0) - (b.p.year ?? 0) || a.i - b.i)
    .map(({ p }) => p);

  const maxLoc = Math.max(1, ...timeline.map((p) => projectLoc[p.id]?.loc ?? 0));
  const totalLoc = timeline.reduce((s, p) => s + (projectLoc[p.id]?.loc ?? 0), 0);
  const countedCodebases = timeline.filter((p) => projectLoc[p.id]).length;

  /** Size rank among counted projects, 1 = largest. */
  const sizeRank = new Map(
    timeline
      .filter((p) => projectLoc[p.id])
      .sort((a, b) => projectLoc[b.id].loc - projectLoc[a.id].loc)
      .map((p, i) => [p.id, i + 1]),
  );

  // Resting waveform, one bar per project. Length follows the square root of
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

  /** Bars leave for the spine one after another, oldest first. */
  const staggerCss = timeline
    .map(
      (_, i) =>
        `::view-transition-group(wave-bar-${i}),::view-transition-old(wave-bar-${i}),::view-transition-new(wave-bar-${i}){animation-delay:${i * 9}ms}`,
    )
    .join("");
  return { timeline, maxLoc, totalLoc, countedCodebases, sizeRank, baseline, BAR_COUNT, yearMarks, staggerCss };
}
type WaveData = ReturnType<typeof waveData>;
const defaultWave = waveData(projects);

/** The projects wave. `items` defaults to every project in projects.ts. */
export function ProjectWave({ items }: { items?: Project[] } = {}) {
  // The list is fixed for a page's lifetime, so derive it once.
  const [data] = useState<WaveData>(() => (items ? waveData(items) : defaultWave));
  const { timeline, totalLoc, countedCodebases, baseline, BAR_COUNT, yearMarks, staggerCss } = data;
  const wrapRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // The last painted scale and opacity of each bar. Opening the spine moves
  // the bars to a new parent, so React mounts fresh elements; they start
  // from these values so the view transition has a real shape to fly to.
  const painted = useRef<{ s: string; o: string }[]>([]);
  const colRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeRef = useRef(timeline.length - 1);
  const pinnedRef = useRef(false);
  const focusRef = useRef(false);
  const verticalRef = useRef(false);
  const repaintRef = useRef<() => void>(() => undefined);
  const [active, setActive] = useState(timeline.length - 1);
  // A clicked bar is pinned: hover stops switching the caption.
  const [pinned, setPinned] = useState(false);
  // Focus view: the waveform becomes a spine beside the full project details.
  const [focus, setFocus] = useState(false);
  const [wide, setWide] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);

  const vertical = focus && wide;

  useEffect(() => {
    focusRef.current = focus;
    verticalRef.current = vertical;
    // The bars changed shape or orientation: repaint them in place.
    repaintRef.current();
  }, [focus, vertical]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const select = (index: number, pin: boolean) => {
    const next = Math.max(0, Math.min(BAR_COUNT - 1, index));
    activeRef.current = next;
    pinnedRef.current = pin;
    setActive(next);
    setPinned(pin);
    repaintRef.current();
  };

  // Entering or leaving the focus view runs as a transition, so every named
  // bar and the panel animate from their old place to their new one.
  const setFocusAnimated = useCallback((on: boolean) => {
    pinnedRef.current = on;
    startTransition(() => {
      setPinned(on);
      setFocus(on);
      setHovered(null);
    });
  }, []);

  // Deep links (#project-<id>), e.g. from the quick-jump list, open the focus view.
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(/^#project-(.+)$/);
      const index = match ? timeline.findIndex((p) => p.id === match[1]) : -1;
      if (index < 0) return;
      activeRef.current = index;
      pinnedRef.current = true;
      setActive(index);
      setPinned(true);
      setFocus(true);
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [timeline]);

  // Esc steps back (focus view, then pin); arrows switch projects in the focus view.
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return; // the jump list owns the keys
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true]")) return;
      if (event.key === "Escape") {
        if (focusRef.current) {
          setFocusAnimated(false);
        } else if (pinnedRef.current) {
          pinnedRef.current = false;
          setPinned(false);
          repaintRef.current();
        }
        return;
      }
      if (!focusRef.current || target?.closest("[role=radiogroup]")) return;
      const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (activeRef.current + step + BAR_COUNT) % BAR_COUNT;
      activeRef.current = next;
      setActive(next);
      repaintRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setFocusAnimated, BAR_COUNT]);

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
    // The waveform grows out of its center line on first paint.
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
        let s = baseline[i] + (1 - baseline[i]) * lift;
        if (!introDone) {
          const t = Math.min(1, Math.max(0, (now - introStart - i * 18) / 520));
          if (t < 1) introPending = true;
          s *= 1 - Math.pow(1 - t, 3);
        }
        // CSS picks the axis: scaleY in the wave, scaleX in the spine.
        const o = String(REST_OPACITY + (1 - REST_OPACITY) * glow);
        bar.style.setProperty("--s", String(s));
        bar.style.opacity = o;
        painted.current[i] = { s: String(s), o };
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
      const along = verticalRef.current
        ? (e.clientY - rect.top) / rect.height
        : (e.clientX - rect.left) / rect.width;
      const x = along * BAR_COUNT - 0.5;
      if (targetStrength === 0) currentX = x; // enter at the cursor, don't sweep in from 0
      targetX = x;
      targetStrength = reduced.matches ? 0 : 1;
      const next = Math.max(0, Math.min(BAR_COUNT - 1, Math.round(x)));
      if (focusRef.current) {
        setHovered(next);
      } else if (!pinnedRef.current && next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
      }
      kick();
    };
    const onLeave = () => {
      targetStrength = 0;
      setHovered(null);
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
  }, [BAR_COUNT, baseline]);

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

  const project = timeline[active];
  const loc = projectLoc[project.id];
  const parts = loc ? languageParts(loc.languages) : [];
  const anchor = ((active + 0.5) / BAR_COUNT) * 100;

  const wave = (
    <div
      ref={wrapRef}
      className={`relative select-none ${
        vertical ? "h-full cursor-pointer touch-none" : "cursor-crosshair touch-pan-y"
      }`}
    >
      <div
        aria-hidden="true"
        className={
          vertical
            ? "flex h-full flex-col"
            : `flex items-center ${focus ? "h-12" : "h-24 sm:h-[calc(var(--figure-h)-17.5rem)]"}`
        }
      >
        {timeline.map((p, i) => {
          const pl = projectLoc[p.id];
          const segs = pl ? languageParts(pl.languages) : [];
          return (
            <span
              key={p.id}
              className={
                vertical
                  ? "flex w-full flex-1 items-center justify-center"
                  : "flex h-full flex-1 justify-center"
              }
            >
              <ViewTransition name={`wave-bar-${i}`} default="wave-bar">
                {/* One bar per project: a plain rectangle stacked by language share. */}
                <span
                  ref={(el) => {
                    barRefs.current[i] = el;
                    const last = painted.current[i];
                    if (el && last) {
                      el.style.setProperty("--s", last.s);
                      el.style.opacity = last.o;
                    }
                  }}
                  className={`wave-bar flex will-change-transform ${
                    vertical
                      ? "wave-bar-across h-[min(7px,62%)] w-full flex-row"
                      : "h-full w-[min(7px,55%)] flex-col"
                  }`}
                  style={{ opacity: REST_OPACITY }}
                >
                  {segs.length ? (
                    segs.map((s) => (
                      <span
                        key={s.name}
                        className={vertical ? "block h-full" : "block w-full"}
                        style={{ flexGrow: s.lines, backgroundColor: langVar(s.name) }}
                      />
                    ))
                  ) : (
                    <span className="block flex-1 bg-[var(--wave-rest)]" />
                  )}
                </span>
              </ViewTransition>
            </span>
          );
        })}
      </div>

      {/* One invisible slot per project: the click, focus, and keyboard targets. */}
      <div
        role="radiogroup"
        aria-label="Projects over time, sized by lines of code"
        onKeyDown={onRadioKeys}
        className="absolute inset-0 grid"
        style={
          vertical
            ? { gridTemplateRows: `repeat(${BAR_COUNT}, minmax(0, 1fr))` }
            : { gridTemplateColumns: `repeat(${BAR_COUNT}, minmax(0, 1fr))` }
        }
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
              onClick={() => (focus ? select(j, true) : select(j, !(pinned && j === active)))}
              className={`outline-none focus-visible:rounded-sm focus-visible:ring-1 focus-visible:ring-accent ${
                startsYear ? (vertical ? "border-t border-border" : "border-l border-border") : ""
              }`}
            />
          );
        })}
      </div>

      {/* In the spine, the hovered project's name floats beside its bar. */}
      {vertical && hovered !== null ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-full z-10 mr-8 -translate-y-1/2 whitespace-nowrap rounded border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-primary"
          style={{ top: `${((hovered + 0.5) / BAR_COUNT) * 100}%` }}
        >
          {timeline[hovered].name}
          <span className="text-muted">
            {" · "}
            {projectLoc[timeline[hovered].id] ? full(projectLoc[timeline[hovered].id].loc) : "—"}
          </span>
        </span>
      ) : null}
    </div>
  );

  return (
    <figure
      className={
        vertical ? "grid grid-cols-[4rem_minmax(0,1fr)] gap-5 pt-5" : focus ? "pt-4" : "pt-5"
      }
    >
      <style>{staggerCss}</style>

      {focus ? null : (
        <>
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
              {loc
                ? [...parts]
                    .sort((a, b) => b.lines - a.lines)
                    .slice(0, 2)
                    .map((p) => (
                      <span key={p.name} className="flex items-center gap-1">
                        <span className="size-1.5" style={{ backgroundColor: langVar(p.name) }} />
                        {p.label}
                        <span className="text-muted tabular-nums">{pctOf(p.lines, loc.loc)}</span>
                      </span>
                    ))
                : null}
            </p>
          </div>
        </>
      )}

      {vertical ? (
        // The spine: two-digit years on the left, bars on the right, full panel height.
        <div className="grid h-[var(--figure-h)] grid-cols-[1.5rem_minmax(0,1fr)] gap-1">
          <div className="relative font-mono text-[9px] text-muted tabular-nums" aria-hidden="true">
            {yearMarks.map((m) => (
              <span key={m.year} className="absolute left-0" style={{ top: `${(m.at / BAR_COUNT) * 100}%` }}>
                ’{String(m.year).slice(2)}
              </span>
            ))}
          </div>
          {wave}
        </div>
      ) : (
        wave
      )}

      {focus ? null : (
        <>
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
            {full(totalLoc)} lines across {countedCodebases} codebases
            <span className="hidden sm:inline">
              {pinned ? " · esc to unpin" : " · click a name to open it"}
            </span>
          </p>
        </>
      )}

      <ViewTransition name="project-panel" default="panel">
        {focus ? (
          <ProjectDetail
            project={project}
            index={active}
            vertical={vertical}
            data={data}
            onStep={(step) => select(active + step < 0 ? BAR_COUNT - 1 : (active + step) % BAR_COUNT, true)}
            onClose={() => setFocusAnimated(false)}
          />
        ) : (
          <ProjectCaption
            key={project.id}
            project={project}
            index={active}
            onOpen={() => setFocusAnimated(true)}
          />
        )}
      </ViewTransition>
    </figure>
  );
}

const eyebrow = "font-mono text-[10px] uppercase tracking-widest text-muted";
const column = "min-w-0 border-t border-border pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0";

/** Compact caption under the wave: a preview of the active project. */
function ProjectCaption({
  project,
  index,
  onOpen,
}: {
  project: Project;
  index: number;
  onOpen: () => void;
}) {
  return (
    <figcaption
      aria-live="polite"
      className="page-enter mt-4 grid gap-3 rounded-lg border border-border bg-surface px-4 py-3 sm:h-44 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
    >
      <div className="min-w-0 overflow-hidden">
        <p className={eyebrow}>
          {String(index + 1).padStart(2, "0")} / {project.year} · {project.domain}
        </p>
        {/* The name opens the focus view; it is a button, not a link. */}
        <button
          type="button"
          onClick={onOpen}
          className="group mt-1 inline-flex items-baseline gap-1.5 text-left font-medium text-primary transition-colors hover:text-accent"
        >
          {project.name}
          <span
            aria-hidden="true"
            className="font-mono text-[10px] text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
          >
            open →
          </span>
        </button>
        <p className="mt-1 text-sm leading-5 text-secondary">{project.summary}</p>
        <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-muted">{project.highlight}</p>
      </div>
      <div className={column}>
        <p className={eyebrow}>Built with</p>
        <p className="mt-1 text-sm leading-5 text-primary">{project.stack.join(", ")}</p>
        {project.team ? <p className={`mt-1.5 ${eyebrow}`}>Team project</p> : null}
      </div>
    </figcaption>
  );
}

/** Everything known about one project, beside the spine. */
function ProjectDetail({
  project,
  index,
  vertical,
  data,
  onStep,
  onClose,
}: {
  project: Project;
  index: number;
  vertical: boolean;
  data: WaveData;
  onStep: (step: 1 | -1) => void;
  onClose: () => void;
}) {
  const loc = projectLoc[project.id];
  const languages = loc ? Object.entries(loc.languages).sort((a, b) => b[1] - a[1]) : [];
  const category = projectCategories.find((c) => c.id === project.category)?.label;
  const { sizeRank, BAR_COUNT, countedCodebases, totalLoc } = data;
  const rank = sizeRank.get(project.id);
  const navButton =
    "rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-secondary transition-colors hover:border-secondary hover:text-primary";

  return (
    <section
      aria-label={`${project.name} details`}
      className={`flex flex-col rounded-lg border border-border bg-surface px-5 py-4 ${
        vertical ? "h-[var(--figure-h)]" : "mt-3"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className={eyebrow}>
          {[`${String(index + 1).padStart(2, "0")} / ${BAR_COUNT}`, project.year, project.domain, category]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => onStep(-1)} aria-label="Previous project" className={navButton}>
            ←
          </button>
          <button type="button" onClick={() => onStep(1)} aria-label="Next project" className={navButton}>
            →
          </button>
          <button type="button" onClick={onClose} className={`${navButton} uppercase tracking-widest`}>
            Esc ×
          </button>
        </div>
      </div>

      {/* Keyed so each project fades in when you switch. */}
      <div key={project.id} aria-live="polite" className="page-enter mt-2 flex min-h-0 flex-1 flex-col">
        <h2 className="text-xl font-medium tracking-tight text-primary">{project.name}</h2>
        <p className="mt-1 line-clamp-2 text-sm leading-5 text-secondary">{project.summary}</p>

        <div className="mt-4 grid min-h-0 gap-5 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-3">
            <div>
              <p className={eyebrow}>About</p>
              <p className="mt-1 text-sm leading-5 text-secondary">{project.highlight}</p>
            </div>
            <div>
              <p className={eyebrow}>Built with</p>
              <ul className="mt-1.5 flex flex-wrap gap-1">
                {project.stack.map((s) => (
                  <li
                    key={s}
                    className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-secondary"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <ul className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
              {project.live ? (
                <li>
                  <DetailLink href={project.live}>
                    {project.live.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </DetailLink>
                </li>
              ) : null}
              {project.repo ? (
                <li>
                  <DetailLink href={project.repo}>{project.repo.replace("https://github.com/", "")}</DetailLink>
                </li>
              ) : (
                <li className="text-xs text-muted">Private repository</li>
              )}
            </ul>
          </div>

          <div className="min-w-0 sm:border-l sm:border-border sm:pl-5">
            <p className={eyebrow}>Lines of code</p>
            {loc ? (
              <>
                <p className="mt-0.5 text-2xl font-semibold tracking-tight text-primary">{full(loc.loc)}</p>
                <p className="font-mono text-[10px] text-muted">
                  #{rank} of {countedCodebases} by size · {((loc.loc / totalLoc) * 100).toFixed(1)}% of
                  all code
                </p>
                <div
                  role="img"
                  aria-label={`Language split: ${languages.map(([n, l]) => `${n} ${pctOf(l, loc.loc)}`).join(", ")}`}
                  className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-sm"
                >
                  {languageParts(loc.languages).map((p) => (
                    <span
                      key={p.name}
                      className="block h-full"
                      style={{ flexGrow: p.lines, backgroundColor: langVar(p.name) }}
                    />
                  ))}
                </div>
                <ul aria-hidden="true" className="mt-2 space-y-0.5 font-mono text-[11px] text-secondary">
                  {languages.slice(0, 6).map(([name, lines]) => (
                    <li key={name} className="flex items-center gap-1.5">
                      <span className="size-1.5 shrink-0" style={{ backgroundColor: langVar(name) }} />
                      <span className="truncate">{name}</span>
                      <span className="ml-auto tabular-nums text-muted">
                        {full(lines)} · {pctOf(lines, loc.loc)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 text-sm text-secondary">Not counted</p>
            )}
            {project.team ? (
              <p className="mt-3 text-xs leading-5 text-muted">Team project · whole repository counted</p>
            ) : null}
          </div>
        </div>

        <p className="mt-auto hidden pt-3 font-mono text-[10px] text-muted sm:block">
          {vertical ? "↑ ↓ or the spine to switch" : "← → to switch"} · esc returns to the wave
        </p>
      </div>
    </section>
  );
}

/** Thin segmented bar of the language split, labelled with names and shares. */
export function LanguageMix({ loc, languages }: { loc: number; languages: Record<string, number> }) {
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

function DetailLink({ href, children }: { href: string; children: React.ReactNode }) {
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
