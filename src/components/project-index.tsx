"use client";

import { useEffect, useState } from "react";
import {
  projectCategories,
  projects,
  projectsArchiveUrl,
  type Project,
  type ProjectCategory,
} from "@/data/projects";
import { ArrowUpRight, GitHubMark, PlusMinus } from "./icons";

type Filter = ProjectCategory | "all";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export function ProjectIndex({ items = projects }: { items?: Project[] } = {}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  // Deep links (#project-<id>), e.g. from the quick-jump list, open that row.
  useEffect(() => {
    function openFromHash() {
      const match = window.location.hash.match(/^#project-(.+)$/);
      const target = match && items.find((p) => p.id === match[1]);
      if (!target) return;
      setFilter("all");
      setOpenId(target.id);
      requestAnimationFrame(() =>
        document
          .getElementById(`project-${target.id}`)
          ?.scrollIntoView({ block: "start" }),
      );
    }
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, [items]);

  const visible =
    filter === "all" ? items : items.filter((p) => p.category === filter);

  return (
    <div>
      <div
        role="group"
        aria-label="Filter projects by category"
        className="-mx-6 flex gap-x-5 overflow-x-auto whitespace-nowrap border-b border-border px-6 text-sm [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        {projectCategories.map((cat) => {
          const active = filter === cat.id;
          const count =
            cat.id === "all"
              ? items.length
              : items.filter((p) => p.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(cat.id)}
              className={`-mb-px border-b py-2.5 transition-colors ${
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-secondary"
              }`}
            >
              {cat.label}
              <span className="ml-1.5 font-mono text-xs text-muted tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <ul>
        {visible.map((project, i) => (
          <ProjectRow
            key={project.id}
            project={project}
            index={i + 1}
            open={openId === project.id}
            onToggle={() =>
              setOpenId((id) => (id === project.id ? null : project.id))
            }
          />
        ))}
      </ul>

      <p className="pt-5 text-sm text-muted">
        More experiments and older work are on{" "}
        <a
          href={projectsArchiveUrl}
          {...external}
          className="text-secondary underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-secondary"
        >
          GitHub
        </a>
        .
      </p>
    </div>
  );
}

function ProjectRow({
  project,
  index,
  open,
  onToggle,
}: {
  project: Project;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  const detailsId = `project-${project.id}-details`;
  const primaryHref = project.live ?? project.repo;

  return (
    <li
      id={`project-${project.id}`}
      className="scroll-mt-8 border-b border-border"
    >
      <div className="group grid grid-cols-[3rem_1fr_auto] items-baseline gap-x-4 py-4">
        <span className="flex flex-col gap-0.5 font-mono tabular-nums">
          <span aria-hidden="true" className="text-[10px] text-muted/70">
            {String(index).padStart(2, "0")}
          </span>
          <span className="text-xs text-muted">{project.year ?? ""}</span>
        </span>

        <div className="min-w-0">
          {primaryHref ? (
            <a
              href={primaryHref}
              {...external}
              className="font-medium text-primary underline decoration-transparent underline-offset-4 transition-colors hover:decoration-secondary"
            >
              {project.name}
            </a>
          ) : (
            <span className="font-medium text-primary">{project.name}</span>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={detailsId}
            className="mt-1 block w-full cursor-pointer text-left text-sm leading-6 text-secondary transition-colors hover:text-primary"
          >
            {project.summary}
          </button>
        </div>

        <div className="flex items-center gap-3 text-muted">
          <span className="hidden font-mono text-xs sm:inline">
            {project.domain}
          </span>
          {project.repo ? (
            <a
              href={project.repo}
              {...external}
              aria-label={`${project.name} on GitHub`}
              className="transition-colors hover:text-primary"
            >
              <GitHubMark />
            </a>
          ) : null}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={detailsId}
            aria-label={`${open ? "Hide" : "Show"} details for ${project.name}`}
            className="-m-1 rounded p-1 transition-colors hover:text-primary"
          >
            <PlusMinus open={open} />
          </button>
        </div>
      </div>

      {/* grid-rows 0fr -> 1fr animates height without measuring the DOM. */}
      <div
        id={detailsId}
        role="region"
        aria-label={`${project.name} details`}
        inert={!open}
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="ml-[calc(3rem+1rem)] space-y-3 pb-5 text-sm leading-6">
            <p className="text-secondary">{project.highlight}</p>
            <p className="font-mono text-xs text-muted">
              {project.stack.join(" · ")}
            </p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {project.live ? (
                <li>
                  <DetailLink href={project.live}>
                    {project.live.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </DetailLink>
                </li>
              ) : null}
              {project.liveExtra?.map((link) => (
                <li key={link.href}>
                  <DetailLink href={link.href}>{link.label}</DetailLink>
                </li>
              ))}
              {project.repo ? (
                <li>
                  <DetailLink href={project.repo}>GitHub</DetailLink>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>
    </li>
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
