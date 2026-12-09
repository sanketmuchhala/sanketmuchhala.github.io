import type { ReactNode } from "react";

type SectionProps = {
  id: string;
  title: string;
  /** Heading level; 1 when the section is the page itself. */
  level?: 1 | 2;
  /** Optional muted note on the right of the heading row, e.g. a count. */
  meta?: ReactNode;
  children: ReactNode;
};

export function Section({ id, title, level = 2, meta, children }: SectionProps) {
  const headingId = `${id}-heading`;
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-8">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <Heading id={headingId} className="text-sm font-medium text-primary">
          {title}
        </Heading>
        {meta ? (
          <span className="font-mono text-xs text-muted tabular-nums">{meta}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
