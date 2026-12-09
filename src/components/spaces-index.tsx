import { spaces, type Space } from "@/data/profile";
import { ArrowUpRight } from "./icons";
import { DocumentMark, GraphMark, TerminalMark } from "./marks";

const marks: Record<Space["mark"], (props: { className?: string }) => React.ReactNode> = {
  terminal: TerminalMark,
  graph: GraphMark,
  document: DocumentMark,
};

export function SpacesIndex() {
  return (
    <ul>
      {spaces.map((space) => {
        const Mark = marks[space.mark];
        const isExternal = space.href.startsWith("http");
        return (
          <li key={space.address} className="border-b border-border">
            <a
              href={space.href}
              {...(isExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="group flex items-center gap-4 py-4"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-secondary transition-colors group-hover:border-secondary group-hover:text-primary">
                <Mark className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-[13px] text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                  {space.address}
                </span>
                <span className="mt-0.5 block text-sm text-muted transition-colors group-hover:text-secondary">
                  {space.description}
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
