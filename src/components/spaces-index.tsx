import { spaces, type Space } from "@/data/profile";
import { ArrowUpRight } from "./icons";
import { DocumentMark, GraphMark, TerminalMark } from "./marks";

const marks: Record<Space["mark"], (props: { className?: string }) => React.ReactNode> = {
  terminal: TerminalMark,
  graph: GraphMark,
  document: DocumentMark,
};

/**
 * Each space is a tall box, side by side, filling the page frame so this
 * page matches the size of every other page. Phones stack them.
 */
export function SpacesIndex() {
  return (
    <ul className="grid gap-3 pt-5 sm:h-full sm:grid-cols-3">
      {spaces.map((space) => {
        const Mark = marks[space.mark];
        const isExternal = space.href.startsWith("http");
        return (
          <li key={space.address}>
            <a
              href={space.href}
              {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group flex h-full flex-col justify-between gap-6 rounded-lg border border-border p-4 transition-colors hover:border-secondary sm:p-5"
            >
              <div className="flex items-start justify-between">
                <span className="flex size-10 items-center justify-center rounded-lg border border-border text-secondary transition-colors group-hover:border-secondary group-hover:text-primary">
                  <Mark className="size-4" />
                </span>
                <ArrowUpRight className="size-3.5 text-muted transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-primary">{space.description}</p>
                <p className="mt-1 truncate font-mono text-[11px] text-secondary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                  {space.address}
                </p>
              </div>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
