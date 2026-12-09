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
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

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
  }

  function navigateHistory(direction: -1 | 1) {
    if (history.length === 0) return;
    const next = Math.max(-1, Math.min(history.length - 1, historyIndex + direction));
    setHistoryIndex(next);
    setValue(next === -1 ? "" : history[history.length - 1 - next]);
  }

  return (
    <section
      aria-label="Portfolio terminal"
      className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm sm:flex-1"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          <span className="font-mono text-xs text-secondary">portfolio://shell</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
          read only
        </span>
      </div>

      <div
        ref={outputRef}
        aria-live="polite"
        className="h-80 min-h-0 space-y-4 overflow-y-auto sm:h-auto sm:flex-1 px-4 py-4 font-mono text-xs leading-6 sm:px-5"
        onClick={() => inputRef.current?.focus()}
      >
        {entries.map((entry, index) => (
          <div key={`${entry.command}-${index}`}>
            {entry.command ? (
              <p className="text-primary">
                <span className="mr-2 text-accent" aria-hidden="true">$</span>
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
        <form onSubmit={submit} className="flex items-center gap-2">
          <label htmlFor="terminal-command" className="text-accent">$</label>
          <input
            ref={inputRef}
            id="terminal-command"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setValue(event.target.value)}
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
            className="min-w-0 flex-1 bg-transparent text-primary caret-accent outline-none placeholder:text-muted"
            placeholder="Type a command…"
          />
          <button type="submit" className="sr-only">Run command</button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-4 py-2.5 font-mono text-[10px] text-muted sm:px-5">
        <span>try</span>
        {commands.slice(0, 5).map((command) => (
          <button
            key={command}
            type="button"
            onClick={() => {
              setValue(command);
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
