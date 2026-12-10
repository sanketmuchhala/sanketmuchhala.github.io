"use client";

import Link from "next/link";
import { profile } from "@/data/profile";
import { NavLinks, type NavItem } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

const nav: NavItem[] = [
  { label: "Experience", href: "/experience/" },
  { label: "Building", href: "/building/" },
  { label: "Projects", href: "/projects/" },
  { label: "Writing", href: "/writing/" },
];

/** Opens the keyboard jump list; QuickJump listens for this event. */
function openJump() {
  window.dispatchEvent(new CustomEvent("sm:open-jump"));
}

export function SiteHeader() {
  return (
    <header className="page-gutter mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-5 gap-y-3 pt-[max(1rem,env(safe-area-inset-top))] md:pt-12">
      <Link
        href="/"
        className="order-1 inline-flex min-h-11 items-center text-[15px] font-medium tracking-tight text-primary lg:inline lg:min-h-0"
      >
        {profile.name}
      </Link>
      <nav
        aria-label="Primary"
        className="order-3 w-full md:order-2 md:ml-auto md:w-auto"
      >
        <NavLinks items={nav} />
      </nav>
      <div className="order-2 ml-auto flex items-center gap-2 md:order-3 md:ml-0">
        <button
          type="button"
          onClick={openJump}
          aria-label="Open quick jump"
          title="Jump to… ( / or ⌘K )"
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md border border-border px-2 py-1 font-mono text-[11px] text-muted transition-colors hover:text-primary lg:min-h-0 lg:min-w-0"
        >
          <span aria-hidden="true">⌘</span>K
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
