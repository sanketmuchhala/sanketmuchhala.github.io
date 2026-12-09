"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";

/**
 * Hidden laptop: the intro monogram (and the command palette) boots a
 * small "computer" whose screen is the browser-based desktop simulator.
 * The iframe receives its src on first open and stays mounted after, so
 * reopening is instant and scroll position survives — the same contract
 * as the original homepage Easter egg.
 */
export function ClaudosOverlay() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const openOverlay = useCallback(() => {
    setMounted(true);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onEvent = () => openOverlay();
    window.addEventListener("sm:open-claudos", onEvent);
    return () => window.removeEventListener("sm:open-claudos", onEvent);
  }, [openOverlay]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!mounted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Desktop simulator"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-200 sm:p-8 ${
        open ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <button
        type="button"
        aria-label="Close desktop simulator"
        onClick={close}
        tabIndex={open ? 0 : -1}
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] dark:bg-black/60"
      />
      <div className="relative flex h-full max-h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
          </span>
          <span className="truncate font-mono text-[11px] text-muted">
            claudos — desktop
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close"
            className="ml-auto -m-1 rounded p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-primary"
          >
            <svg
              className="size-3.5"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        {open ? (
          <iframe
            src={profile.easterEggs.claudos}
            title="ClaudOS desktop simulator"
            className="h-full w-full flex-1 bg-bg"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : null}
      </div>
    </div>
  );
}
