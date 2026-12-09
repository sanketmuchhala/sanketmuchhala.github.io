"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";

const SCREEN_WIDTH = 1280;
const SCREEN_HEIGHT = 800;

/** A scaled desktop inside the original portfolio's MacBook-style enclosure. */
export function ClaudosOverlay() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState(1);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const displayRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const openOverlay = useCallback(() => {
    setMounted(true);
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    window.addEventListener("sm:open-claudos", openOverlay);
    return () => window.removeEventListener("sm:open-claudos", openOverlay);
  }, [openOverlay]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!open) {
      dialog.close();
      return;
    }
    dialog.showModal();
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
    };
  }, [open, mounted]);

  useEffect(() => {
    const display = displayRef.current;
    if (!display) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / SCREEN_WIDTH);
    });
    observer.observe(display);
    return () => observer.disconnect();
  }, [mounted]);

  if (!mounted) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="ClaudOS desktop in a MacBook"
      className="laptop-dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={close}
        aria-label="Close desktop"
        className="laptop-close"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
      <div className="laptop-shell">
        <div className="laptop-lid">
          <div className="laptop-bezel" aria-hidden="true">
            <span className="laptop-camera" />
          </div>
          <div ref={displayRef} className="laptop-display">
            <iframe
              src={profile.easterEggs.claudos}
              title="ClaudOS desktop simulator"
              width={SCREEN_WIDTH}
              height={SCREEN_HEIGHT}
              className="laptop-desktop"
              style={{ transform: `scale(${scale})` }}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
          <div className="laptop-chin" aria-hidden="true" />
        </div>
        <div className="laptop-base" aria-hidden="true">
          <div className="laptop-notch" />
        </div>
      </div>
    </dialog>
  );
}
