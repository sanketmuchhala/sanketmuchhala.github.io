import type { ReactNode } from "react";

/**
 * Page body that sits in the vertical center of the space between header
 * and footer. Long content (e.g. the project index) simply grows from the
 * top, because my-auto only centers when there is room to spare.
 */
export function CenteredPage({ children }: { children: ReactNode }) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-16 outline-none sm:py-20"
    >
      <div className="page-enter my-auto w-full">{children}</div>
    </main>
  );
}
