import { certifications } from "@/data/certifications";
import { ArrowUpRight } from "./icons";

/**
 * Credentials as a grid of boxes that fills the page frame, so this page
 * is the same size as every other page. Phones stack them at natural height.
 */
export function CertificationList() {
  return (
    <ul className="grid gap-3 pt-5 sm:h-full sm:grid-cols-2 sm:auto-rows-fr">
      {certifications.map((cert, index) => {
        const body = (
          <>
            <div className="flex items-baseline justify-between font-mono text-xs tabular-nums text-muted">
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="inline-flex items-center gap-1.5">
                {cert.year}
                {cert.href ? (
                  <ArrowUpRight className="size-3 transition-colors group-hover:text-primary" />
                ) : null}
              </span>
            </div>
            <div className="mt-6 sm:mt-0">
              <h2 className="text-sm font-medium leading-6 text-primary">
                <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                  {cert.name}
                </span>
              </h2>
              <p className="mt-0.5 text-sm text-secondary">{cert.issuer}</p>
            </div>
          </>
        );
        const box =
          "group flex h-full flex-col justify-between rounded-lg border border-border p-4 sm:p-5";
        return (
          <li key={cert.name}>
            {cert.href ? (
              <a
                href={cert.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${box} transition-colors hover:border-secondary`}
              >
                {body}
              </a>
            ) : (
              <div className={box}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
