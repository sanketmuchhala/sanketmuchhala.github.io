import { spaces } from "@/data/profile";
import { ArrowUpRight } from "./icons";

export function SpacesIndex() {
  return (
    <ul>
      {spaces.map((space) => {
        const isExternal = space.href.startsWith("http");
        return (
          <li key={space.address} className="border-b border-border">
            <a
              href={space.href}
              {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            >
              <span className="font-mono text-[13px] text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                {space.address}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-muted transition-colors group-hover:text-secondary sm:text-right">
                {space.description}
                <ArrowUpRight className="size-3" />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
