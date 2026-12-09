import Link from "next/link";
import { profile } from "@/data/profile";
import { ThemeToggle } from "./theme-toggle";

const nav = [
  { label: "Projects", href: "/#projects" },
  { label: "Certifications", href: "/#certifications" },
  { label: "Writing", href: "/#writing" },
  { label: "Terminal", href: profile.links.terminal, external: true },
  { label: "Skill Map", href: "/skill-map/" },
];

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-2xl flex-wrap items-center gap-x-6 gap-y-3 px-6 pt-10 sm:pt-14">
      <Link
        href="/"
        className="order-1 text-[15px] font-medium tracking-tight text-primary"
      >
        {profile.name}
      </Link>
      <nav
        aria-label="Primary"
        className="order-3 w-full sm:order-2 sm:ml-auto sm:w-auto"
      >
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary">
          {nav.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="transition-colors hover:text-primary"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="order-2 ml-auto sm:order-3 sm:ml-0">
        <ThemeToggle />
      </div>
    </header>
  );
}
