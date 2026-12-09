import type { ReactNode } from "react";

/**
 * Page body that sits in the vertical center of the space between header
 * and footer. Long content (e.g. the project index) simply grows from the
 * top, because my-auto only centers when there is room to spare.
 */
export function CenteredPage({
  children,
  compact = false,
}: {
  children: ReactNode;
  /** Less vertical padding, for pages that need the room. */
  compact?: boolean;
}) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className={`mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 outline-none ${
        compact ? "py-6 sm:py-8" : "py-16 sm:py-20"
      }`}
    >
      <div className="page-enter my-auto w-full">{children}</div>
    </main>
  );
}
