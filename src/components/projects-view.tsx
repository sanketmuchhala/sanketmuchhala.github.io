"use client";

import Link from "next/link";
import { useState } from "react";
import { ProjectIndex } from "./project-index";
import { ProjectWave } from "./project-wave";

type View = "wave" | "list";

/** Projects page body: the wave chart, or the full list as its table view. */
export function ProjectsView() {
  const [view, setView] = useState<View>("wave");
  return (
    <section id="projects" aria-labelledby="projects-heading" className="flex h-full min-h-0 flex-col">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <h1 id="projects-heading" className="text-sm font-medium text-primary">
          Projects
        </h1>
        <div className="flex items-baseline gap-4 font-mono text-xs">
          {/* The skill map and terminal live here instead of the top nav. */}
          <nav aria-label="More ways to explore" className="flex gap-3">
            <Link href="/skill-map/" className="text-muted transition-colors hover:text-primary">
              Skill map
            </Link>
            <Link href="/terminal/" className="text-muted transition-colors hover:text-primary">
              Terminal
            </Link>
          </nav>
          <span aria-hidden="true" className="h-3 w-px self-center bg-border" />
          <div role="group" aria-label="Projects view" className="flex gap-3">
            {(["wave", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`capitalize transition-colors ${
                  view === v ? "text-primary" : "text-muted hover:text-secondary"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
      {view === "wave" ? (
        <ProjectWave />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ProjectIndex />
        </div>
      )}
    </section>
  );
}
