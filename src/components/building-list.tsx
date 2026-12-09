import { building } from "@/data/projects";
import { projectLoc } from "@/data/project-loc";
import { ArrowUpRight } from "./icons";
import { LanguageMix } from "./project-wave";

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Products in active development, each with its size and language split. */
export function BuildingList() {
  return (
    // Rows share the frame's height, so the last rule lands on the frame's
    // bottom edge like every other page; phones use natural height.
    <ul className="flex flex-col sm:h-full">
      {building.map((p) => {
        const loc = projectLoc[p.id];
        return (
          <li
            key={p.id}
            id={p.id}
            className="grid scroll-mt-8 gap-x-5 gap-y-2 border-b border-border py-3 sm:flex-1 sm:grid-cols-[minmax(0,1fr)_10.5rem] sm:content-center"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 className="font-medium text-primary">
                  {p.live ? (
                    <a
                      href={p.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-secondary"
                    >
                      {p.name}
                    </a>
                  ) : (
                    p.name
                  )}
                </h2>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                  {[p.year ? `Since ${p.year}` : null, p.domain].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="mt-1 text-sm leading-5 text-secondary sm:[@media(max-height:860px)]:line-clamp-2">
                {p.summary}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {p.live ? (
                  <a
                    href={p.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary"
                  >
                    {host(p.live)}
                    <ArrowUpRight className="size-3 text-muted" />
                  </a>
                ) : null}
                <span className="font-mono text-xs text-muted sm:max-md:text-[10px]">{p.stack.join(" · ")}</span>
              </div>
            </div>

            <div className="sm:border-l sm:border-border sm:pl-5">
              <p className="hidden font-mono text-[10px] uppercase tracking-widest text-muted sm:block">
                Lines of code
              </p>
              {loc ? (
                <div className="flex items-center gap-4 sm:block">
                  <p className="shrink-0 text-sm font-semibold text-primary sm:mt-0.5 sm:text-lg">
                    {loc.loc.toLocaleString("en-US")}
                    <span className="font-normal text-muted sm:hidden"> lines</span>
                  </p>
                  <div className="min-w-0 flex-1">
                    <LanguageMix loc={loc.loc} languages={loc.languages} />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-secondary sm:mt-0.5">Lines not counted yet</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
