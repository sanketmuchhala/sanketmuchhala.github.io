import { profile } from "@/data/profile";
import { LocalTime } from "./local-time";

const footerLinks = [
  { label: "GitHub", href: profile.links.github },
  { label: "LinkedIn", href: profile.links.linkedin },
  { label: "Email", href: `mailto:${profile.email}` },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-3xl px-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-6 text-xs text-muted">
        <p className="tabular-nums">© 2026 {profile.name}</p>
        <p className="hidden font-mono text-[11px] sm:block" aria-hidden="true">
          <kbd className="font-mono">/</kbd> jump · <kbd className="font-mono">T</kbd>{" "}
          theme · the monogram boots a laptop
        </p>
        <ul className="flex items-center gap-x-4">
          <li className="hidden font-mono text-[11px] md:inline">
            <LocalTime />
          </li>
          {footerLinks.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                {...(link.href.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="transition-colors hover:text-primary"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
