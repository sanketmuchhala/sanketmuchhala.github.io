import type { ReactNode } from "react";

type SectionProps = {
  id: string;
  /** One-based position in the page, rendered as a mono index tick. */
  index: number;
  title: string;
  /** Optional muted note on the right of the heading row, e.g. a count. */
  meta?: ReactNode;
  children: ReactNode;
};

export function Section({ id, index, title, meta, children }: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-8">
      <div className="flex items-baseline gap-3 border-b border-border pb-3">
        <span
          aria-hidden="true"
          className="font-mono text-xs text-muted tabular-nums"
        >
          {String(index).padStart(2, "0")}
        </span>
        <h2 id={headingId} className="text-sm font-medium text-primary">
          {title}
        </h2>
        {meta ? (
          <span className="ml-auto font-mono text-xs text-muted tabular-nums">
            {meta}
          </span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
