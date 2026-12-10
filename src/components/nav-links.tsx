"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href: string; external?: boolean };

/** Compact four-tab bar on phones; the original inline nav returns on tablets. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="grid grid-cols-4 gap-2 text-[clamp(0.6875rem,2.9vw,0.875rem)] text-secondary md:flex md:flex-wrap md:gap-x-4 md:gap-y-1 md:text-sm">
      {items.map((item) => {
        const current = pathname === item.href || pathname === item.href.replace(/\/$/, "");
        const className = `inline-flex min-h-11 items-center justify-center text-center transition-colors hover:text-primary lg:inline lg:min-h-0 ${
          current ? "text-primary underline decoration-border underline-offset-[6px]" : ""
        }`;
        return (
          <li key={item.label} className="min-w-0">
            {item.external ? (
              <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
                {item.label}
              </a>
            ) : (
              <Link href={item.href} aria-current={current ? "page" : undefined} className={className}>
                {item.label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
