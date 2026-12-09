"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { profile, spaces } from "@/data/profile";
import { building, projects } from "@/data/projects";
import { writing } from "@/data/writing";
import { toggleTheme } from "@/lib/theme";
import { MARKET_SYMBOLS, STRIP_SYMBOLS } from "@/data/market-symbols";

type JumpItem = {
  label: string;
  hint: string;
  keywords?: string;
  href?: string;
  external?: boolean;
  /** Palette actions run a function instead of navigating. */
  run?: () => void;
};

/** The homepage chart listens for #chart=SYMBOL; from other pages this goes home first. */
const chartHref = (symbol: string) => `/#chart=${symbol}`;

/** A typed ticker (1–5 capital letters) gets its own row at the top. */
function tickerItem(query: string): JumpItem | null {
  const symbol = query.trim();
  if (!/^[A-Z]{1,5}$/.test(symbol)) return null;
  if (MARKET_SYMBOLS.includes(symbol)) {
    return { label: `Chart ${symbol}`, hint: "market", href: chartHref(symbol) };
  }
  return { label: `${symbol} isn't in this build's market data`, hint: "market" };
}

function buildItems(): JumpItem[] {
  return [
    { label: "Home", hint: "page", href: "/" },
    { label: "Building", hint: "page", href: "/building/" },
    { label: "Projects", hint: "page", href: "/projects/" },
    { label: "Certifications", hint: "page", href: "/certifications/" },
    { label: "Terminal", hint: "page", href: "/terminal/" },
    { label: "Writing", hint: "page", href: "/writing/" },
    { label: "Experience", hint: "page", href: "/experience/" },
    { label: "Interactive spaces", hint: "page", href: "/spaces/" },
    {
      label: "Toggle theme",
      hint: "action",
      keywords: "light dark mode",
      run: () => toggleTheme(),
    },
    ...STRIP_SYMBOLS.map((symbol) => ({
      label: `Chart ${symbol}`,
      hint: "market",
      keywords: "stock ticker market price intraday",
      href: chartHref(symbol),
    })),
    {
      label: "Boot the laptop",
      hint: "action",
      keywords: "claudos desktop easter egg screen",
      run: () => window.dispatchEvent(new CustomEvent("sm:open-claudos")),
    },
    {
      label: "RTX 5090 tracker",
      hint: "action",
      keywords: "rtx restock gpu hack",
      href: profile.easterEggs.rtxTracker,
      external: true,
    },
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
}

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
 * Command palette: "/" or Cmd/Ctrl+K opens it; sections, projects,
 * spaces, posts, and a few quiet actions (theme, the hidden laptop, the
 * RTX tracker) are one search away. "T" still toggles the theme directly.
 */
export function QuickJump() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const items = useMemo(() => buildItems(), []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const ticker = tickerItem(query);
    // Prefix matches first, then word-start matches, then anywhere.
    const score = (item: JumpItem) => {
      const haystack = `${item.label} ${item.keywords ?? ""}`.toLowerCase();
      const label = item.label.toLowerCase();
      if (label.startsWith(q)) return 0;
      if (label.split(/[\s./-]+/).some((w) => w.startsWith(q))) return 1;
      if (haystack.includes(q) || item.hint.startsWith(q)) return 2;
      return -1;
    };
    const matches = items
      .map((item) => ({ item, s: score(item) }))
      .filter((r) => r.s >= 0)
      .sort((a, b) => a.s - b.s)
      .map((r) => r.item);
    // The typed ticker leads; drop a duplicate "Chart X" row below it.
    return ticker ? [ticker, ...matches.filter((m) => m.label !== ticker.label)] : matches;
  }, [query, items]);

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
      if (item.run) {
        item.run();
        return;
      }
      if (!item.href) return;
      if (item.external) {
        window.open(item.href, "_blank", "noopener,noreferrer");
        return;
      }
      const url = new URL(item.href, window.location.href);
      if (url.pathname === window.location.pathname && url.hash) {
        // Same page: update the hash so the projects index (or the market
        // chart) can react to it. Re-picking the current hash still fires.
        if (window.location.hash === url.hash) {
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        } else {
          window.location.hash = url.hash;
        }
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
    window.addEventListener("sm:open-jump", open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("sm:open-jump", open);
    };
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
      <div className="flex items-center gap-2 border-b border-border px-4">
        <span aria-hidden="true" className="font-mono text-xs text-muted">
          ›
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onInputKey}
          placeholder="Jump to…"
          aria-label="Jump to a section, project, space, or action"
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
              key={`${item.hint}-${item.label}`}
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
