"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { projects, type Project } from "@/data/projects";
import { projectLoc } from "@/data/project-loc";
import { ArrowUpRight } from "./icons";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Y-axis ceiling and gridlines, in lines of code. */
const SCALE_MAX = 30_000;
const GRID = [10_000, 20_000, 30_000];

const LANG_SLOTS = ["TypeScript", "Python", "JavaScript", "CSS"] as const;
const langVar = (name: string) =>
  `var(--lang-${LANG_SLOTS.includes(name as never) ? name.toLowerCase() : "other"})`;

const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}K` : String(n);
const full = (n: number) => n.toLocaleString("en-US");

export const totalLoc = Object.values(projectLoc).reduce((s, p) => s + p.loc, 0);
export const countedCodebases = Object.keys(projectLoc).length;

export function ProjectWave() {
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const bars = useRef<(HTMLButtonElement | null)[]>([]);

  // Deep links (#project-<id>), e.g. from the quick-jump list, select that bar.
  useEffect(() => {
    function selectFromHash() {
      const match = window.location.hash.match(/^#project-(.+)$/);
      const index = match ? projects.findIndex((p) => p.id === match[1]) : -1;
      if (index >= 0) setSelected(index);
    }
    const frame = requestAnimationFrame(selectFromHash);
    window.addEventListener("hashchange", selectFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", selectFromHash);
    };
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    let next: number | null = null;
    if (step) next = (selected + step + projects.length) % projects.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = projects.length - 1;
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    bars.current[next]?.focus();
  }

  const focus = hovered ?? selected;
  const project = projects[selected];

  return (
    <div className="pt-4">
      <div className="relative">
        {/* Gridlines with their tick labels; the bars sit on top. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {GRID.map((value) => (
            <div
              key={value}
              className="absolute inset-x-0 border-t border-border"
              style={{ bottom: `${(value / SCALE_MAX) * 100}%` }}
            >
              <span className="absolute right-0 -top-4 font-mono text-[10px] text-muted tabular-nums">
                {compact(value)}
              </span>
            </div>
          ))}
        </div>

        <div
          role="radiogroup"
          aria-label="Projects by lines of code"
          onKeyDown={onKeyDown}
          onPointerLeave={() => setHovered(null)}
          className="relative flex h-28 items-end border-b border-secondary/40 pr-8 sm:h-32"
        >
          {projects.map((p, i) => (
            <WaveBar
              key={p.id}
              project={p}
              index={i}
              selected={i === selected}
              showValue={i === focus}
              // A brightness ripple spreads out from the bar under the pointer.
              ripple={Math.max(0, 1 - Math.abs(i - focus) / 3.5)}
              ref={(el) => {
                bars.current[i] = el;
              }}
              onSelect={() => setSelected(i)}
              onHover={() => setHovered(i)}
            />
          ))}
        </div>
      </div>

      {/* Readout: the hovered project, or the totals when nothing is hovered. */}
      <p className="mt-2 flex justify-between gap-4 font-mono text-[11px] text-muted">
        <span aria-hidden={hovered !== null} className="truncate">
          {hovered !== null ? (
            <>
              <span className="text-primary">{projects[hovered].name}</span>
              {" · "}
              {projectLoc[projects[hovered].id]
                ? `${full(projectLoc[projects[hovered].id].loc)} lines`
                : "not counted"}
            </>
          ) : (
            `${full(totalLoc)} lines · ${countedCodebases} codebases`
          )}
        </span>
        <span className="hidden shrink-0 sm:inline">← → to browse</span>
      </p>

      <ProjectCard key={project.id} project={project} />
    </div>
  );
}

function WaveBar({
  project,
  index,
  selected,
  showValue,
  ripple,
  ref,
  onSelect,
  onHover,
}: {
  project: Project;
  index: number;
  selected: boolean;
  showValue: boolean;
  ripple: number;
  ref: (el: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onHover: () => void;
}) {
  const loc = projectLoc[project.id]?.loc;
  const height = loc ? Math.max(2, (loc / SCALE_MAX) * 100) : 0;
  const label = loc
    ? `${project.name}, ${full(loc)} lines of code`
    : `${project.name}, code not counted`;

  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      onPointerEnter={onHover}
      onFocus={onHover}
      // The whole column is the hit target, not just the painted bar.
      className="group relative flex h-full flex-1 cursor-pointer items-end justify-center outline-none"
    >
      {loc ? (
        <span
          className="wave-bar relative block w-[min(20px,70%)] rounded-t-[4px] transition-[background-color,opacity] duration-300 group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-bg"
          style={{
            height: `${height}%`,
            animationDelay: `${index * 45}ms`,
            backgroundColor: selected ? "var(--accent)" : "var(--text-muted)",
            opacity: selected ? 1 : 0.38 + 0.5 * ripple,
          }}
        >
          {showValue ? (
            <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] text-primary tabular-nums">
              {compact(loc)}
            </span>
          ) : null}
        </span>
      ) : (
        // No public codebase to count: a hollow marker on the baseline.
        <span
          className="mb-1 block size-2 rounded-full border border-muted transition-colors group-focus-visible:ring-2 group-focus-visible:ring-accent"
          style={{ backgroundColor: selected ? "var(--accent)" : "transparent" }}
        />
      )}
    </button>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const loc = projectLoc[project.id];
  const primary = project.live ?? project.repo;

  return (
    <article aria-live="polite" className="page-enter mt-4 space-y-2.5">
      <header className="flex items-baseline justify-between gap-4">
        <h2 className="text-base font-medium text-primary">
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
        </h2>
        <span className="shrink-0 font-mono text-xs text-muted">
          {[project.year, project.domain].filter(Boolean).join(" · ")}
        </span>
      </header>

      <p className="text-sm leading-6 text-secondary">{project.summary}</p>

      {loc ? <LanguageMix loc={loc.loc} languages={loc.languages} /> : (
        <p className="font-mono text-xs text-muted">Code not public, so not counted.</p>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-1">
        <p className="font-mono text-xs text-muted">{project.stack.join(" · ")}</p>
        <ul className="flex gap-x-4 text-sm">
          {project.live ? (
            <li>
              <CardLink href={project.live}>Live</CardLink>
            </li>
          ) : null}
          {project.repo ? (
            <li>
              <CardLink href={project.repo}>GitHub</CardLink>
            </li>
          ) : null}
        </ul>
      </div>
    </article>
  );
}

/** Thin segmented bar of the language split, labelled with names and shares. */
function LanguageMix({ loc, languages }: { loc: number; languages: Record<string, number> }) {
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
  const shown = parts.filter((p) => p.lines / loc >= 0.01);

  const pct = (n: number) => {
    const v = (n / loc) * 100;
    return v < 1 ? "<1%" : `${Math.round(v)}%`;
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-primary">
          {full(loc)} <span className="text-muted">lines</span>
        </span>
      </div>
      <div
        role="img"
        aria-label={`Language split: ${parts.map((p) => `${p.name} ${pct(p.lines)}`).join(", ")}`}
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
      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-secondary">
        {shown.map((p) => (
          <li
            key={p.name}
            className="flex items-center gap-1.5"
            title={p.folded?.join(", ")}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: langVar(p.name) }} />
            {p.name === "Other" && p.folded?.length === 1 ? p.folded[0] : p.name}{" "}
            <span className="text-muted tabular-nums">{pct(p.lines)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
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
