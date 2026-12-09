import { writing } from "@/data/writing";

export function WritingList() {
  if (writing.length === 0) {
    return <p className="py-3 text-sm text-secondary">Notes are on the way.</p>;
  }
  return (
    <ul>
      {writing.map((entry) => (
        <li key={entry.slug} className="border-b border-border">
          <a
            href={entry.href}
            className="group grid items-baseline gap-x-4 gap-y-1 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)]"
          >
            <time
              dateTime={entry.date}
              className="font-mono text-xs text-muted tabular-nums"
            >
              {entry.date.slice(0, 7)}
            </time>
            <span>
              <span className="block font-medium text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                {entry.title}
              </span>
              <span className="mt-0.5 block text-sm text-secondary">
                {entry.description}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
