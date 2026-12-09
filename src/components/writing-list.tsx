import { writing } from "@/data/writing";

const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * Posts as boxes that share the page frame's height, so this page is the
 * same size as every other page however many posts there are.
 */
export function WritingList() {
  if (writing.length === 0) {
    return <p className="py-3 text-sm text-secondary">Notes are on the way.</p>;
  }
  return (
    <ul className="grid gap-3 pt-5 sm:h-full sm:auto-rows-fr">
      {writing.map((entry) => (
        <li key={entry.slug}>
          <a
            href={entry.href}
            className="group flex h-full flex-col justify-between gap-8 rounded-lg border border-border p-5 transition-colors hover:border-secondary sm:p-6"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Essay ·{" "}
                <time dateTime={entry.date} className="tabular-nums">
                  {monthYear(entry.date)}
                </time>
              </p>
              <h2 className="mt-3 text-xl font-medium tracking-tight text-primary sm:text-2xl">
                {entry.title}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-secondary">{entry.description}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start text-sm text-primary underline decoration-border underline-offset-4 transition-colors group-hover:decoration-secondary">
              Read
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
