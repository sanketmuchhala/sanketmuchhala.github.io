"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Project } from "@/data/projects";
import { ProjectIndex } from "./project-index";
import { ProjectWave } from "./project-wave";
import { SiteRace } from "./site-race";
import { SiteRoster } from "./site-roster";

type View = "wave" | "list";
type Tab = "source" | "sites";

/** Project wave/list, plus the Sites tab: a list with a preview card (or the commit race chart). */
export function ProjectsView({
  sites,
  items,
  sitesView = "list",
}: { sites?: Project[]; items?: Project[]; sitesView?: "race" | "list" } = {}) {
  const [view, setView] = useState<View>("wave");
  const [tab, setTab] = useState<Tab>("source");
  const [selectedSite, setSelectedSite] = useState<string>();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hasSites = Boolean(sites?.length);
  const showSites = hasSites && tab === "sites";

  // Existing quick-jump links must still find projects moved into Sites.
  useEffect(() => {
    function fromHash() {
      const hash = window.location.hash;
      const id = hash.match(/^#project-(.+)$/)?.[1];
      const site = sites?.find((project) => project.id === id);
      if (hasSites && (hash === "#sites" || site)) {
        setSelectedSite(site?.id);
        setTab("sites");
      } else if (id) {
        setTab("source");
      }
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [sites, hasSites]);

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    let next: Tab;
    if (event.key === "Home") next = "source";
    else if (event.key === "End") next = "sites";
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") next = tab === "source" ? "sites" : "source";
    else return;
    event.preventDefault();
    setTab(next);
    tabRefs.current[next === "source" ? 0 : 1]?.focus();
  }

  const tabClass = (on: boolean) =>
    `text-sm font-medium transition-colors ${on ? "text-primary" : "text-muted hover:text-secondary"}`;

  return (
    <section id="projects" aria-labelledby="projects-heading" className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-3 border-b border-border pb-3">
        {hasSites ? (
          <>
            <h1 id="projects-heading" className="sr-only">Projects</h1>
            <div role="tablist" aria-label="Projects" onKeyDown={onTabKey} className="flex items-baseline gap-5">
              {(["source", "sites"] as const).map((value, index) => (
                <button
                  key={value}
                  ref={(element) => { tabRefs.current[index] = element; }}
                  id={`projects-tab-${value}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  aria-controls={`projects-panel-${value}`}
                  tabIndex={tab === value ? 0 : -1}
                  onClick={() => setTab(value)}
                  className={tabClass(tab === value)}
                >
                  {value === "source" ? "Projects" : "Sites"}
                </button>
              ))}
            </div>
          </>
        ) : (
          <h1 id="projects-heading" className="text-sm font-medium text-primary">Projects</h1>
        )}
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 font-mono text-xs">
          <nav aria-label="More ways to explore" className="flex gap-3">
            <Link href="/skill-map/" className="text-muted transition-colors hover:text-primary">Skill map</Link>
            <Link href="/terminal/" className="text-muted transition-colors hover:text-primary">Terminal</Link>
          </nav>
          <span aria-hidden="true" className="h-3 w-px self-center bg-border" />
          {showSites ? (
            <span className="text-muted tabular-nums">{sites!.length} live</span>
          ) : (
            <div role="group" aria-label="Projects view" className="flex gap-3">
              {(["wave", "list"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  onClick={() => setView(value)}
                  className={`capitalize transition-colors ${view === value ? "text-primary" : "text-muted hover:text-secondary"}`}
                >
                  {value}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {hasSites ? (
        <div
          id={`projects-panel-${showSites ? "source" : "sites"}`}
          role="tabpanel"
          aria-labelledby={`projects-tab-${showSites ? "source" : "sites"}`}
          hidden
        />
      ) : null}
      <div
        id={`projects-panel-${showSites ? "sites" : "source"}`}
        role={hasSites ? "tabpanel" : undefined}
        aria-labelledby={hasSites ? `projects-tab-${showSites ? "sites" : "source"}` : undefined}
        className="flex min-h-0 flex-1 flex-col"
      >
        {showSites ? (
          sitesView === "list" ? (
            <SiteRoster key={selectedSite ?? "sites"} sites={sites!} initialSiteId={selectedSite} />
          ) : (
            <SiteRace key={selectedSite ?? "sites"} sites={sites!} initialSiteId={selectedSite} />
          )
        ) : view === "wave" ? (
          <ProjectWave items={items} />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <ProjectIndex items={items} />
          </div>
        )}
      </div>
    </section>
  );
}
