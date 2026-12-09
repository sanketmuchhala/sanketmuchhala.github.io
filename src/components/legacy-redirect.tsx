/**
 * Static-export friendly redirect for URLs from the previous version of
 * the site. React hoists the <meta> into <head>, so browsers follow it
 * immediately; the visible link is a fallback.
 */
export function LegacyRedirect({ to }: { to: string }) {
  return (
    <main id="main" className="mx-auto w-full max-w-2xl px-6 py-16 sm:py-20">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <p className="text-sm text-secondary">
        This page has moved.{" "}
        <a
          href={to}
          className="text-primary underline decoration-border underline-offset-4 hover:decoration-secondary"
        >
          Continue
        </a>
        .
      </p>
    </main>
  );
}
