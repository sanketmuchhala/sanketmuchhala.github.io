"use client";

import { profile } from "@/data/profile";
import type { FrontierPayload } from "@/data/frontier-labs";
import { FrontierComputePulse } from "./frontier-compute-pulse";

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

export function Intro({ frontier }: { frontier: FrontierPayload }) {
  return (
    <section aria-label="Introduction" className="space-y-8">
      <FrontierComputePulse data={frontier} />

      <div className="space-y-5">
        <h1 className="font-mono text-xs font-normal uppercase tracking-wider text-muted">
          <span className="sr-only">{profile.name}, </span>
          {profile.role} — {profile.location}
        </h1>
        <div className="space-y-4 text-[15px] leading-7 text-secondary">
          {profile.intro.map((line) => (
            <AccentLine key={line} text={line} />
          ))}
        </div>
        <div className="space-y-2 pt-1">
          <p className="font-serif-accent text-[15px] text-muted">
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
          <p className="font-serif-accent text-[15px] text-muted">
            <button
              type="button"
              onClick={openDesktop}
              className="group inline-flex items-center gap-1 underline decoration-border underline-offset-4 transition-colors hover:text-secondary hover:decoration-secondary"
            >
              wanna see what’s on my desktop?
              <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
