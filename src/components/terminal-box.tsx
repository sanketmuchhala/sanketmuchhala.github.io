"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { projects } from "@/data/projects";
import { profile } from "@/data/profile";

type Entry = { command: string; output: string[] };

const commands = ["help", "whoami", "projects", "skills", "contact", "clear"];

function runCommand(input: string): string[] {
  const [command, ...args] = input.trim().split(/\s+/);
  const query = args.join(" ").toLowerCase();

  switch (command?.toLowerCase()) {
    case "help":
      return [
        "Available commands",
        "  whoami                 A short introduction",
        "  projects [search]      Browse projects by name",
        "  skills                 Areas of focus",
        "  contact                Get in touch",
        "  clear                  Clear this terminal",
      ];
    case "whoami":
      return [
        `${profile.name} · ${profile.role}`,
        ...profile.intro.map((line) => line.replaceAll("*", "")),
      ];
    case "projects": {
      const matches = projects.filter((project) =>
        `${project.name} ${project.summary} ${project.stack.join(" ")}`
          .toLowerCase()
          .includes(query),
      );
      return matches.length
        ? matches.map((project) => `${project.name} — ${project.summary}`)
        : [`No projects found for “${query}”. Try “projects” to see everything.`];
    }
    case "skills":
      return [
        "Applied AI · LLM systems · Agent workflows · Data science · Software engineering",
        "Python · TypeScript · SQL · PyTorch · TensorFlow · RAG · Cloud infrastructure",
      ];
    case "contact":
      return [
        `Email  ${profile.email}`,
        `GitHub ${profile.links.github.replace(/^https?:\/\//, "")}`,
      ];
    default:
      return [`command not found: ${command}. Type “help” to see available commands.`];
  }
}

/** Help rows ("  name   description") get the name in green. */
function Line({ text }: { text: string }) {
  const row = /^ {2}(\S+(?: \[\w+\])?)(\s+)(.*)$/.exec(text);
  if (!row) return <p className="whitespace-pre-wrap break-words">{text}</p>;
  return (
    <p className="whitespace-pre-wrap break-words">
      {"  "}
      <span className="text-accent">{row[1]}</span>
      {row[2]}
      {row[3]}
    </p>
  );
}

/** zsh-style prompt: user@host in green, cwd, then %. */
function Prompt() {
  return (
    <span aria-hidden="true" className="mr-2 whitespace-pre">
      <span className="text-accent">sanket@portfolio</span>
      <span className="text-secondary"> ~ %</span>
    </span>
  );
}

export function TerminalBox() {
  const [entries, setEntries] = useState<Entry[]>([
    {
      command: "",
      output: [
        "Portfolio shell · read-only",
        "Explore projects and profile details. Type “help” to get started.",
      ],
    },
  ]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [caret, setCaret] = useState(0);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const loginRef = useRef<HTMLParagraphElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // The login stamp is the visitor's own clock, so it is written after
  // hydration instead of baked into the static page.
  useEffect(() => {
    if (!loginRef.current) return;
    const now = new Date();
    const stamp = now.toLocaleString("en-US", {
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
  }, [entries]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = value.trim();
    if (!command) return;
    if (command.toLowerCase() === "clear") {
      setEntries([]);
    } else {
      setEntries((current) => [
        ...current,
        { command, output: runCommand(command) },
      ]);
    }
    setHistory((current) => [...current, command]);
    setHistoryIndex(-1);
    setValue("");
    setCaret(0);
  }

  function navigateHistory(direction: -1 | 1) {
    if (history.length === 0) return;
    const next = Math.max(-1, Math.min(history.length - 1, historyIndex + direction));
    setHistoryIndex(next);
    const recalled = next === -1 ? "" : history[history.length - 1 - next];
    setValue(recalled);
    setCaret(recalled.length);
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
          sanket — -zsh — 80×24
        </p>
      </div>

      <div
        ref={outputRef}
        aria-live="polite"
        className="mac-screen h-80 min-h-0 space-y-3 overflow-y-auto px-3.5 py-3 font-mono text-[12px] leading-[1.6] sm:h-auto sm:flex-1"
        onClick={() => inputRef.current?.focus()}
      >
        <p ref={loginRef} className="text-secondary">
          Last login on ttys000
        </p>
        {entries.map((entry, index) => (
          <div key={`${entry.command}-${index}`}>
            {entry.command ? (
              <p className="text-primary">
                <Prompt />
                {entry.command}
              </p>
            ) : null}
            <div className="text-secondary">
              {entry.output.map((line, lineIndex) => (
                <Line key={`${line}-${lineIndex}`} text={line} />
              ))}
            </div>
          </div>
        ))}
        <form onSubmit={submit} className="flex items-center">
          <label htmlFor="terminal-command">
            <Prompt />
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
              }}
              onSelect={syncCaret}
              onKeyUp={syncCaret}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  navigateHistory(1);
                } else if (event.key === "ArrowDown") {
                  event.preventDefault();
                  navigateHistory(-1);
                }
              }}
              aria-label="Enter a terminal command"
              className="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none selection:bg-accent/30"
            />
          </div>
          <button type="submit" className="sr-only">Run command</button>
        </form>
      </div>

      <div className="mac-statusbar flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 font-mono text-[10px] text-secondary">
        <span>try</span>
        {commands.slice(0, 5).map((command) => (
          <button
            key={command}
            type="button"
            onClick={() => {
              setValue(command);
              setCaret(command.length);
              inputRef.current?.focus();
            }}
            className="rounded-md border border-border px-2 py-0.5 transition-colors hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent focus-visible:outline-none"
          >
            {command}
          </button>
        ))}
        <span className="ml-auto hidden sm:inline">↑ ↓ history</span>
      </div>
    </section>
  );
}
