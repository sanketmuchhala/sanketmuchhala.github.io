import type { ReactNode } from "react";

type SectionProps = {
  id: string;
  title: string;
  /** Optional muted note on the right of the heading row, e.g. a count. */
  meta?: ReactNode;
  children: ReactNode;
};

export function Section({ id, title, meta, children }: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-8">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <h2 id={headingId} className="text-sm font-medium text-primary">
          {title}
        </h2>
        {meta ? (
          <span className="font-mono text-xs text-muted tabular-nums">{meta}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
