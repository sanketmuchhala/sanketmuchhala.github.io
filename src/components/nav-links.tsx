"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href: string; external?: boolean };

/** Primary nav; marks the current page with aria-current and full ink. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary">
      {items.map((item) => {
        if (item.external) {
          return (
            <li key={item.label}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-primary"
              >
                {item.label}
              </a>
            </li>
          );
        }
        const current = pathname === item.href || pathname === item.href.replace(/\/$/, "");
        // Static pages in public/ (e.g. /skill-map/) need a full page load.
        const isAppRoute = item.href !== "/skill-map/";
        const className = `transition-colors hover:text-primary ${
          current ? "text-primary underline decoration-border underline-offset-[6px]" : ""
        }`;
        return (
          <li key={item.label}>
            {isAppRoute ? (
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={className}
              >
                {item.label}
              </Link>
            ) : (
              <a href={item.href} className={className}>
                {item.label}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
