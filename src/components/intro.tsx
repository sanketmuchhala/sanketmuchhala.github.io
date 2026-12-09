"use client";

import { introLinks, profile } from "@/data/profile";
import { SignalField } from "./signal-field";
import { MonogramMark } from "./marks";
import { TextLink } from "./text-link";

/**
 * Renders intro copy from data. Segments wrapped in *asterisks* become
 * italic serif accents — the one editorial flourish in an otherwise
 * utilitarian column.
 */
function AccentLine({ text }: { text: string }) {
  const parts = text.split(/\*([^*]+)\*/g);
  return (
    <p>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <em key={i} className="font-serif-accent text-primary">
            {part}
          </em>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  );
}

/** Hidden-in-plain-sight trigger: boots the desktop overlay (see ClaudOS). */
function openDesktop() {
  window.dispatchEvent(new CustomEvent("sm:open-claudos"));
}

export function Intro() {
  return (
    <section aria-label="Introduction" className="space-y-8">
      <div>
        <div className="h-40 w-full sm:h-52">
          <SignalField />
        </div>
        {/* Instrument strip: coordinates on the left, index tick on the right. */}
        <div className="mt-1 flex items-baseline justify-between border-t border-border pt-2 font-mono text-[10px] tracking-wide text-muted">
          <span className="tabular-nums">40.7128°N · 74.0060°W</span>
          <span>SIG/00</span>
        </div>
      </div>

      <div className="flex items-start justify-between gap-6">
        <div className="space-y-5">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">
            {profile.role} — {profile.location}
          </p>
          <div className="space-y-4 text-[15px] leading-7 text-secondary">
            {profile.intro.map((line) => (
              <AccentLine key={line} text={line} />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-primary">
            {introLinks.map((link) => (
              <li key={link.label}>
                <TextLink href={link.href}>{link.label}</TextLink>
              </li>
            ))}
          </ul>
          <p className="font-serif-accent pt-1 text-[15px] text-muted">
            p.s. still hunting for an RTX?{" "}
            <a
              href={profile.easterEggs.rtxTracker}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1 underline decoration-border underline-offset-4 transition-colors hover:text-secondary hover:decoration-secondary"
            >
              need a hack
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </a>
          </p>
        </div>

        <div className="group relative shrink-0">
          <button
            type="button"
            onClick={openDesktop}
            aria-label="See what's on my screen"
            className="rounded-lg text-secondary transition-colors hover:text-primary"
          >
            <MonogramMark />
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute right-0 top-full z-10 mt-2 whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1.5 font-mono text-[11px] text-secondary opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
          >
            See what&rsquo;s on my screen
          </span>
        </div>
      </div>
    </section>
  );
}
