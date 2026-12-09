"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  complete,
  executeCommand,
  type Completion,
  type TerminalBlock,
  type TerminalResult,
} from "@/lib/terminal/commands";
import { promptPath } from "@/lib/terminal/filesystem";
import { portfolio } from "@/lib/terminal/data";
import { getTheme, setTheme } from "@/lib/theme";

type Entry = { id: number; command: string; cwd: string; result: TerminalResult; interrupted?: boolean };

const quickCommands = ["help", "projects", "skills", "experience", "ls", "contact"];

const welcome: TerminalResult = {
  title: "",
  blocks: [
    {
      type: "text",
      text: `${portfolio.person.name} · ${portfolio.person.role}. A read-only shell over projects, skills, and experience.`,
    },
    {
      type: "text",
      tone: "muted",
      text: "Type help to see every command. Tab completes, ↑ ↓ recall history.",
    },
    {
      type: "commands",
      commands: ["help", "projects", "ls", "skills python --evidence"].map((c) => ({ label: c, command: c })),
    },
  ],
};

const toneClass = {
  muted: "text-secondary",
  accent: "text-accent",
  warning: "mac-warning",
  error: "mac-error",
} as const;

const isInternal = (url: string) => url.startsWith("/") && !url.startsWith("//");

/** zsh-style prompt: user@host in green, the working directory, then %. */
function Prompt({ cwd }: { cwd: string }) {
  return (
    <span aria-hidden="true" className="mr-2 whitespace-pre">
      <span className="text-accent">sanket@portfolio</span>
      <span className="text-secondary"> {promptPath(cwd)} %</span>
    </span>
  );
}

function Destination({ url, children }: { url: string; children: React.ReactNode }) {
  const className = "text-primary underline decoration-border underline-offset-[3px] hover:decoration-accent";
  if (isInternal(url))
    return (
      <Link href={url} className={className}>
        {children}
      </Link>
    );
  return (
    <a href={url} className={className} {...(url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
      {children}
    </a>
  );
}

/** A command the visitor can click instead of typing. */
function Runnable({ command, onRun, children }: { command: string; onRun: (c: string) => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onRun(command);
      }}
      className="text-left text-accent underline decoration-transparent underline-offset-[3px] transition-colors hover:decoration-current focus-visible:decoration-current focus-visible:outline-none"
    >
      {children}
    </button>
  );
}

function Block({ block, onRun }: { block: TerminalBlock; onRun: (c: string) => void }) {
  switch (block.type) {
    case "text":
      return <p className={`whitespace-pre-wrap break-words ${block.tone ? toneClass[block.tone] : "text-primary"}`}>{block.text}</p>;
    case "rows":
      return (
        <dl className="grid grid-cols-[minmax(0,max-content)_1fr] gap-x-4">
          {block.rows.map((row) => (
            <div key={row.label + row.value} className="contents">
              <dt className="text-accent">{row.label}</dt>
              <dd className="break-words text-secondary">
                {row.href ? <Destination url={row.href}>{row.value}</Destination> : row.value}
              </dd>
            </div>
          ))}
        </dl>
      );
    case "list":
      return (
        <ul className="space-y-1.5">
          {block.items.map((item, index) => (
            <li key={`${item.title}-${index}`}>
              <div className="flex flex-wrap items-baseline gap-x-3">
                {item.command ? (
                  <Runnable command={item.command} onRun={onRun}>
                    <span className="whitespace-pre">{item.title}</span>
                  </Runnable>
                ) : item.href ? (
                  <Destination url={item.href}>{item.title}</Destination>
                ) : (
                  <span className="whitespace-pre text-primary">{item.title}</span>
                )}
                {item.meta ? <span className="text-[11px] text-secondary">{item.meta}</span> : null}
              </div>
              {item.description ? <p className="break-words text-secondary">{item.description}</p> : null}
            </li>
          ))}
        </ul>
      );
    case "commands":
      return (
        <div className="flex flex-wrap gap-x-4 gap-y-0.5">
          {block.commands.map((c) => (
            <span key={c.command}>
              <Runnable command={c.command} onRun={onRun}>
                {c.label}
              </Runnable>
              {c.description ? <span className="ml-2 text-secondary">{c.description}</span> : null}
            </span>
          ))}
        </div>
      );
    case "code":
      return <pre className="whitespace-pre-wrap break-words font-mono text-primary">{block.text}</pre>;
    case "links":
      return (
        <ul>
          {block.links.map((link) => (
            <li key={link.url} className="flex flex-wrap gap-x-3">
              <span className="text-accent">{link.label}</span>
              <Destination url={link.url}>{link.url.replace(/^mailto:/, "")}</Destination>
            </li>
          ))}
        </ul>
      );
  }
}

/**
 * The portfolio shell: a read-only virtual filesystem and command set over
 * the shared portfolio graph (lib/terminal), dressed as a macOS Terminal
 * window. Commands only read bundled data; `open` and `graph` navigate to
 * known destinations, never to visitor-supplied URLs.
 */
export function TerminalBox() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([{ id: 0, command: "", cwd: "/", result: welcome }]);
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [focused, setFocused] = useState(false);
  const [cwd, setCwd] = useState("/");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [completionIndex, setCompletionIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const loginRef = useRef<HTMLParagraphElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  // The login stamp is the visitor's own clock, so it is written after
  // hydration instead of baked into the static page.
  useEffect(() => {
    if (!loginRef.current) return;
    const stamp = new Date().toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    loginRef.current.textContent = `Last login: ${stamp.replaceAll(",", "")} on ttys000`;
  }, []);

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight });
  }, [entries, completions]);

  function setInput(next: string) {
    setValue(next);
    setCaret(next.length);
  }

  function run(raw: string) {
    const command = raw.trim();
    setInput("");
    setCompletions([]);
    setHistoryIndex(-1);
    if (!command) {
      setEntries((current) => [...current, { id: nextId.current++, command: "", cwd, result: { title: "", blocks: [] } }]);
      return;
    }
    const result = executeCommand(command, { history, theme: getTheme(), cwd });
    setHistory((current) => [...current, command]);
    const action = result.action;
    if (action?.type === "clear") {
      setEntries([]);
      return;
    }
    setEntries((current) => [...current, { id: nextId.current++, command, cwd, result }]);
    if (action?.type === "directory") setCwd(action.path);
    if (action?.type === "theme") setTheme(action.theme);
    if (action?.type === "navigate") {
      const { url } = action;
      if (isInternal(url)) window.setTimeout(() => router.push(url), 450);
      else if (url.startsWith("mailto:")) window.location.href = url;
      else window.open(url, "_blank", "noopener,noreferrer");
    }
    inputRef.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (completions.length) {
      setInput(completions[completionIndex].value);
      setCompletions([]);
      return;
    }
    run(value);
  }

  function navigateHistory(direction: -1 | 1) {
    if (history.length === 0) return;
    const next = Math.max(-1, Math.min(history.length - 1, historyIndex + direction));
    setHistoryIndex(next);
    setInput(next === -1 ? "" : history[history.length - 1 - next]);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      if (completions.length) {
        setCompletionIndex((i) => (i + 1) % completions.length);
        return;
      }
      const options = complete(value, cwd);
      if (options.length === 1) setInput(options[0].value);
      else if (options.length > 1) {
        setCompletions(options);
        setCompletionIndex(0);
      }
    } else if (event.key === "Escape" && completions.length) {
      event.preventDefault();
      setCompletions([]);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      if (completions.length) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setCompletionIndex((i) => (i + step + completions.length) % completions.length);
      } else navigateHistory(event.key === "ArrowUp" ? 1 : -1);
    } else if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setEntries([]);
    } else if (event.ctrlKey && event.key.toLowerCase() === "c") {
      const input = event.currentTarget;
      if (input.selectionStart !== input.selectionEnd) return;
      event.preventDefault();
      setEntries((current) => [
        ...current,
        { id: nextId.current++, command: value, cwd, result: { title: "", blocks: [] }, interrupted: true },
      ]);
      setInput("");
      setCompletions([]);
    }
  }

  const syncCaret = () => setCaret(inputRef.current?.selectionStart ?? value.length);

  return (
    <section
      aria-label="Portfolio terminal"
      className="mac-window flex min-h-0 flex-col overflow-hidden rounded-[10px] sm:flex-1"
    >
      {/* Title bar: traffic lights on the left, centred window title. The
          lights are decoration, so they are hidden from assistive tech. */}
      <div className="mac-titlebar relative flex h-[30px] shrink-0 items-center px-3">
        <div className="mac-lights flex items-center gap-2" aria-hidden="true">
          <span className="mac-light mac-light-close">
            <svg viewBox="0 0 8 8"><path d="M1.5 1.5l5 5m0-5l-5 5" /></svg>
          </span>
          <span className="mac-light mac-light-min">
            <svg viewBox="0 0 8 8"><path d="M1 4h6" /></svg>
          </span>
          <span className="mac-light mac-light-zoom">
            <svg viewBox="0 0 8 8"><path d="M1.5 1.5h3.5l-3.5 3.5zm5 5h-3.5l3.5-3.5z" className="fill-current" /></svg>
          </span>
        </div>
        <p className="pointer-events-none absolute inset-x-0 flex items-center justify-center gap-1.5 text-[12px] font-medium text-secondary">
          <svg viewBox="0 0 18 16" className="h-3 w-3.5" aria-hidden="true">
            <path d="M1 3h6l2 2h8v9H1Z" fill="#9aadb3" />
            <path d="M1 6h16v8H1Z" fill="#bfd1d6" />
          </svg>
          sanket — {promptPath(cwd)} — -zsh
        </p>
      </div>

      <div
        ref={outputRef}
        className="mac-screen h-96 min-h-0 space-y-3 overflow-y-auto px-3.5 py-3 font-mono text-[12px] leading-[1.6] sm:h-auto sm:flex-1"
        onClick={() => {
          if (!window.getSelection()?.toString()) inputRef.current?.focus();
        }}
      >
        <p ref={loginRef} className="text-secondary">
          Last login on ttys000
        </p>
        <div aria-live="polite" className="space-y-3">
          {entries.map((entry) => (
            <div key={entry.id} className="space-y-1">
              {entry.id !== 0 ? (
                <p className="text-primary">
                  <Prompt cwd={entry.cwd} />
                  {entry.command}
                  {entry.interrupted ? <span className="text-secondary">^C</span> : null}
                </p>
              ) : null}
              {entry.result.title && entry.result.title !== "error" ? (
                <p className="font-semibold text-primary">{entry.result.title}</p>
              ) : null}
              {entry.result.blocks.map((block, index) => (
                <Block key={index} block={block} onRun={run} />
              ))}
            </div>
          ))}
        </div>

        <form onSubmit={submit}>
          <div className="flex items-center">
            <label htmlFor="terminal-command">
              <Prompt cwd={cwd} />
            </label>
            {/* The input is invisible and sits over a mirror that draws the
                text with a block cursor, the way Terminal does. */}
            <div className="relative min-w-0 flex-1">
              <p aria-hidden="true" className="whitespace-pre text-primary">
                {value.slice(0, caret)}
                <span className={`mac-cursor ${focused ? "" : "is-idle"}`}>{value[caret] ?? " "}</span>
                {value.slice(caret + 1)}
              </p>
              <input
                ref={inputRef}
                id="terminal-command"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  setCaret(event.target.selectionStart ?? event.target.value.length);
                  setCompletions([]);
                }}
                onSelect={syncCaret}
                onKeyUp={syncCaret}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onKeyDown={onKeyDown}
                role="combobox"
                aria-expanded={completions.length > 0}
                aria-controls="terminal-completions"
                aria-activedescendant={completions.length ? `terminal-completion-${completionIndex}` : undefined}
                aria-label="Enter a terminal command"
                className="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none selection:bg-accent/30"
              />
            </div>
            <button type="submit" className="sr-only">Run command</button>
          </div>
          <ul id="terminal-completions" role="listbox" aria-label="Completions" className={completions.length ? "mt-1 space-y-px" : "hidden"}>
            {completions.map((option, index) => (
              <li
                key={option.value}
                id={`terminal-completion-${index}`}
                role="option"
                aria-selected={index === completionIndex}
                onMouseDown={(event) => {
                  event.preventDefault();
                  setInput(option.value);
                  setCompletions([]);
                  inputRef.current?.focus();
                }}
                className={`flex cursor-pointer gap-3 rounded px-1.5 ${index === completionIndex ? "bg-accent/15" : ""}`}
              >
                <span className="shrink-0 text-accent">{option.label}</span>
                <span className="truncate text-secondary">{option.description}</span>
              </li>
            ))}
          </ul>
        </form>
      </div>

      <div className="mac-statusbar flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 font-mono text-[10px] text-secondary">
        <span>try</span>
        {quickCommands.map((command) => (
          <button
            key={command}
            type="button"
            onClick={() => run(command)}
            className="rounded-md border border-border px-2 py-0.5 transition-colors hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent focus-visible:outline-none"
          >
            {command}
          </button>
        ))}
        <span className="ml-auto hidden sm:inline">tab completes · ↑ ↓ history · ⌃L clears</span>
      </div>
    </section>
  );
}
