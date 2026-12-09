"use client";

import Link from "next/link";
import { profile } from "@/data/profile";
import { ThemeToggle } from "./theme-toggle";

const nav = [
  { label: "Projects", href: "/#projects" },
  { label: "Certifications", href: "/#certifications" },
  { label: "Writing", href: "/#writing" },
  { label: "Skill Map", href: "/skill-map/" },
  { label: "Terminal", href: profile.links.terminal, external: true },
];

/** Opens the keyboard jump list; QuickJump listens for this event. */
function openJump() {
  window.dispatchEvent(new CustomEvent("sm:open-jump"));
}

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-5 gap-y-3 px-6 pt-8 sm:pt-12">
      <Link
        href="/"
        className="text-[15px] font-medium tracking-tight text-primary"
      >
        {profile.name}
      </Link>
      <nav
        aria-label="Primary"
        className="order-3 w-full sm:order-2 sm:ml-auto sm:w-auto"
      >
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-secondary">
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
      <div className="order-2 ml-auto flex items-center gap-1 sm:order-3 sm:ml-0">
        <button
          type="button"
          onClick={openJump}
          aria-label="Open quick jump"
          title="Jump to… ( / or ⌘K )"
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 font-mono text-[11px] text-muted transition-colors hover:text-primary"
        >
          <span aria-hidden="true">⌘</span>K
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
