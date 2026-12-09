"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { spaces } from "@/data/profile";
import { building, projects } from "@/data/projects";
import { writing } from "@/data/writing";
import { toggleTheme } from "@/lib/theme";

type JumpItem = {
  label: string;
  hint: string;
  href: string;
  external?: boolean;
};

const items: JumpItem[] = [
  { label: "Home", hint: "page", href: "/" },
  { label: "Building", hint: "page", href: "/building/" },
  { label: "Projects", hint: "page", href: "/projects/" },
  { label: "Certifications", hint: "page", href: "/certifications/" },
  { label: "Writing", hint: "page", href: "/writing/" },
  ...building.map((p) => ({
    label: p.name,
    hint: "building",
    href: `/building/#${p.id}`,
  })),
  ...projects.map((p) => ({
    label: p.name,
    hint: "project",
    href: `/projects/#project-${p.id}`,
  })),
  ...spaces.map((s) => ({
    label: s.address,
    hint: "space",
    href: s.href,
    external: s.href.startsWith("http"),
  })),
  ...writing.map((w) => ({ label: w.title, hint: "writing", href: w.href })),
];

/** True when the keystroke is meant for a text field, not for shortcuts. */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.isContentEditable ||
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT"
  );
}

/**
 * Keyboard layer: "/" or Cmd/Ctrl+K opens a small jump list; "T" toggles
 * the theme. Nothing is shown until it is asked for.
 */
export function QuickJump() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    // Prefix matches first, then word-start matches, then anywhere.
    const score = (item: JumpItem) => {
      const label = item.label.toLowerCase();
      if (label.startsWith(q)) return 0;
      if (label.split(/[\s./-]+/).some((w) => w.startsWith(q))) return 1;
      if (label.includes(q) || item.hint.startsWith(q)) return 2;
      return -1;
    };
    return items
      .map((item) => ({ item, s: score(item) }))
      .filter((r) => r.s >= 0)
      .sort((a, b) => a.s - b.s)
      .map((r) => r.item);
  }, [query]);

  const open = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setQuery("");
    setActive(0);
    dialog.showModal();
    inputRef.current?.focus();
  }, []);

  const close = useCallback(() => dialogRef.current?.close(), []);

  const go = useCallback(
    (item: JumpItem | undefined) => {
      if (!item) return;
      close();
      if (item.external) {
        window.open(item.href, "_blank", "noopener,noreferrer");
        return;
      }
      const url = new URL(item.href, window.location.href);
      if (url.pathname === window.location.pathname && url.hash) {
        // Same page: update the hash so the projects index can react to it.
        window.location.hash = url.hash;
      } else {
        window.location.href = item.href;
      }
    },
    [close],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (dialogRef.current?.open) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "/") {
        e.preventDefault();
        open();
      } else if (e.key === "t" || e.key === "T") {
        toggleTheme();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function onInputKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  }

  const activeId = results[active] ? `jump-${active}` : undefined;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Jump to"
      onClick={(e) => {
        // Clicking the backdrop (the dialog element itself) closes it.
        if (e.target === dialogRef.current) close();
      }}
      className="mx-auto mt-[15vh] w-[min(28rem,calc(100%-2rem))] rounded-lg border border-border bg-surface p-0 text-primary shadow-sm backdrop:bg-black/20 dark:backdrop:bg-black/50"
    >
      <div className="border-b border-border px-4">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onInputKey}
          placeholder="Jump to…"
          aria-label="Jump to a section, project, or space"
          role="combobox"
          aria-expanded="true"
          aria-controls="jump-list"
          aria-activedescendant={activeId}
          className="w-full bg-transparent py-3 text-sm text-primary outline-none placeholder:text-muted"
        />
      </div>
      <ul id="jump-list" role="listbox" className="max-h-80 overflow-y-auto py-1.5">
        {results.length === 0 ? (
          <li className="px-4 py-2 text-sm text-muted">No matches</li>
        ) : (
          results.map((item, i) => (
            <li
              key={`${item.hint}-${item.href}`}
              id={`jump-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(item)}
              className={`flex cursor-pointer items-baseline justify-between gap-4 px-4 py-1.5 text-sm ${
                i === active ? "bg-surface-hover text-primary" : "text-secondary"
              }`}
            >
              <span className="truncate">{item.label}</span>
              <span className="font-mono text-xs text-muted">{item.hint}</span>
            </li>
          ))
        )}
      </ul>
      <p className="border-t border-border px-4 py-2 font-mono text-[11px] text-muted">
        ↑↓ move · enter open · esc close
      </p>
    </dialog>
  );
}
