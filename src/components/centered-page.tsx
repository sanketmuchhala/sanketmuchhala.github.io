import type { ReactNode } from "react";

/**
 * The one page body every route uses. On screens with room, its height is
 * fixed to --page-h (see globals.css), so the header, title row, and footer
 * land in the same place on every page; content fits inside it, and a
 * section's own list scrolls if it ever runs long. Smaller screens fall
 * back to natural height.
 */
export function CenteredPage({
  children,
  center = false,
}: {
  children: ReactNode;
  /** Center the content inside the frame (the home intro); pages with a
   *  title row keep it at the top so titles line up across pages. */
  center?: boolean;
}) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="page-gutter mx-auto flex w-full max-w-3xl flex-1 flex-col py-8 outline-none"
    >
      <div
        className={`page-enter page-frame flex w-full flex-col sm:my-auto ${
          center ? "justify-center" : ""
        }`}
      >
        {children}
      </div>
    </main>
  );
}
