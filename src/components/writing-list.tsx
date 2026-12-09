import { readFile } from "node:fs/promises";
import path from "node:path";
import { writing, type WritingEntry } from "@/data/writing";

const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** Reading time from the post's own text, for posts hosted on this site. */
async function minutesToRead(entry: WritingEntry) {
  if (!entry.href.startsWith("/blogs/")) return null;
  try {
    const html = await readFile(
      path.join(process.cwd(), "content", "writing", `${entry.slug}.html`),
      "utf8",
    );
    const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 230));
  } catch {
    return null;
  }
}

/**
 * A plain list of posts. A closing line sits on the page frame's bottom
 * edge, so the page keeps the site's single size with any number of posts.
 */
export async function WritingList() {
  const minutes = await Promise.all(writing.map(minutesToRead));
  return (
    <div className="flex flex-col sm:h-full">
      {writing.length === 0 ? (
        <p className="py-3 text-sm text-secondary">Notes are on the way.</p>
      ) : (
        <ul>
          {writing.map((entry, i) => {
            const external = !entry.href.startsWith("/");
            return (
              <li key={entry.slug} className="border-b border-border">
                <a
                  href={entry.href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group flex items-baseline justify-between gap-6 py-4"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-6 text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                      {entry.title}
                    </span>
                    <span className="block text-sm text-secondary">{entry.description}</span>
                  </span>
                  <span className="shrink-0 text-right font-mono text-xs tabular-nums text-muted">
                    <time dateTime={entry.date} className="block">
                      {monthYear(entry.date)}
                    </time>
                    {minutes[i] ? <span className="block">{minutes[i]} min read</span> : null}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-8 border-t border-border pt-3 font-mono text-[11px] text-muted sm:mt-auto">
        {writing.length} {writing.length === 1 ? "essay" : "essays"} · more notes on the way
      </p>
    </div>
  );
}
