import { writing } from "@/data/writing";

export function WritingList() {
  if (writing.length === 0) {
    return <p className="py-4 text-sm text-muted">Notes are on the way.</p>;
  }
  return (
    <ul>
      {writing.map((entry) => (
        <li key={entry.slug} className="border-b border-border">
          <a
            href={entry.href}
            className="group grid grid-cols-[4.5rem_1fr] items-baseline gap-x-4 py-3.5"
          >
            <time
              dateTime={entry.date}
              className="font-mono text-xs text-muted tabular-nums"
            >
              {entry.date.slice(0, 7)}
            </time>
            <span>
              <span className="text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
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
