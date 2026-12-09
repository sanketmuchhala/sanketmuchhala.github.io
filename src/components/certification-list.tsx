import { certifications } from "@/data/certifications";
import { ArrowUpRight } from "./icons";

/** A plain list; rows share the page frame's height, like Building. */
export function CertificationList() {
  return (
    <ul className="flex flex-col sm:h-full">
      {certifications.map((cert) => (
        <li
          key={cert.name}
          className="flex items-baseline justify-between gap-6 border-b border-border py-3 sm:flex-1 sm:items-center"
        >
          <div className="min-w-0">
            <h2 className="text-sm font-medium leading-6 text-primary">
              {cert.href ? (
                <a
                  href={cert.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group underline decoration-transparent underline-offset-4 transition-colors hover:decoration-secondary"
                >
                  {cert.name}
                  <ArrowUpRight className="ml-1 inline-block size-3 text-muted transition-colors group-hover:text-primary" />
                </a>
              ) : (
                cert.name
              )}
            </h2>
            <p className="text-sm text-secondary">{cert.issuer}</p>
          </div>
          <span className="shrink-0 font-mono text-xs tabular-nums text-muted">{cert.year}</span>
        </li>
      ))}
    </ul>
  );
}
