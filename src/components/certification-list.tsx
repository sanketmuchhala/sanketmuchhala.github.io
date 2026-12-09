import { certifications } from "@/data/certifications";

export function CertificationList() {
  return (
    <ul>
      {certifications.map((cert, index) => (
        <li key={cert.name} className="border-b border-border">
          <div className="group grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-baseline gap-3 py-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
            <span
              aria-hidden="true"
              className="font-mono text-xs tabular-nums text-muted"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-medium leading-6 text-primary">
                {cert.href ? (
                  <a
                    href={cert.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary"
                  >
                    {cert.name}
                  </a>
                ) : (
                  cert.name
                )}
              </h2>
              <p className="mt-0.5 text-sm text-secondary">{cert.issuer}</p>
            </div>
            <span className="font-mono text-xs tabular-nums text-muted sm:text-right">
              {cert.year}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
