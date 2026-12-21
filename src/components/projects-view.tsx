"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Project } from "@/data/projects";
import { ProjectIndex } from "./project-index";
import { ProjectWave } from "./project-wave";
import { SiteRace } from "./site-race";
import { SiteRoster } from "./site-roster";

type View = "wave" | "list";
type Tab = "sites" | "source";

/**
 * Projects page body: the wave chart, or the full list as its table view.
 * Given `sites`, the title row splits into two tabs: Projects (the wave,
 * over `items`) first, then Sites, the ones live on their own domains.
 */
export function ProjectsView({
  sites,
  items,
  sitesView = "list",
}: { sites?: Project[]; items?: Project[]; sitesView?: "race" | "list" } = {}) {
  const [view, setView] = useState<View>("wave");
  const [tab, setTab] = useState<Tab>("source");
  const showSites = sites && tab === "sites";
  // #sites opens the Sites tab directly.
  useEffect(() => {
    if (!sites) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === "#sites") setTab("sites");
    });
    return () => cancelAnimationFrame(frame);
  }, [sites]);

  const tabClass = (on: boolean) =>
    `text-sm font-medium transition-colors ${on ? "text-primary" : "text-muted hover:text-secondary"}`;

  return (
    <section id="projects" aria-labelledby="projects-heading" className="flex h-full min-h-0 flex-col">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        {sites ? (
          <div className="flex items-baseline gap-5">
            <h1 id="projects-heading" className="sr-only">
              Projects
            </h1>
            <div role="tablist" aria-label="Projects" className="flex items-baseline gap-5">
              <button type="button" role="tab" aria-selected={tab === "source"} onClick={() => setTab("source")} className={tabClass(tab === "source")}>
                Projects
              </button>
              <button type="button" role="tab" aria-selected={tab === "sites"} onClick={() => setTab("sites")} className={tabClass(tab === "sites")}>
                Sites
              </button>
            </div>
          </div>
        ) : (
          <h1 id="projects-heading" className="text-sm font-medium text-primary">
            Projects
          </h1>
        )}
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
          {showSites ? (
            <>
              <span aria-hidden="true" className="h-3 w-px self-center bg-border" />
              <span className="text-muted tabular-nums">{sites.length} live</span>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
      {showSites ? (
        sitesView === "list" ? <SiteRoster sites={sites} /> : <SiteRace sites={sites} />
      ) : view === "wave" ? (
        <ProjectWave items={items} />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ProjectIndex items={items} />
        </div>
      )}
    </section>
  );
}
