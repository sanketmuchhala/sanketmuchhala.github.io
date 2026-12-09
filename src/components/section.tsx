import type { ReactNode } from "react";

type SectionProps = {
  id: string;
  /** One-based position in the page, rendered as a mono index tick. */
  index?: number;
  /** Heading level; 1 when the section is the page itself. */
  level?: 1 | 2;
  title: string;
  /** Optional muted note on the right of the heading row, e.g. a count. */
  meta?: ReactNode;
  /** Center a short section (title and content together) in the page
   *  frame instead of filling it from the top. */
  center?: boolean;
  children: ReactNode;
};

export function Section({ id, index, level = 2, title, meta, center = false, children }: SectionProps) {
  const headingId = `${id}-heading`;
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`flex h-full min-h-0 scroll-mt-8 flex-col ${center ? "justify-center" : ""}`}
    >
      <div className="flex items-baseline gap-3 border-b border-border pb-3">
        {index !== undefined ? (
          <span
            aria-hidden="true"
            className="font-mono text-xs text-muted tabular-nums"
          >
            {String(index).padStart(2, "0")}
          </span>
        ) : null}
        <Heading id={headingId} className="text-sm font-medium text-primary">
          {title}
        </Heading>
        {meta ? (
          <span className="ml-auto font-mono text-xs text-muted tabular-nums">
            {meta}
          </span>
        ) : null}
      </div>
      {/* Fills the page frame; a long list scrolls here, never the page. */}
      <div
        className={`min-h-0 overflow-y-auto overscroll-contain ${center ? "" : "flex-1"}`}
      >
        {children}
      </div>
    </section>
  );
}
