import { certifications } from "@/data/certifications";

export function CertificationList() {
  return (
    <ul>
      {certifications.map((cert) => {
        const name = cert.href ? (
          <a
            href={cert.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline decoration-transparent underline-offset-4 transition-colors hover:decoration-secondary"
          >
            {cert.name}
          </a>
        ) : (
          <span className="text-primary">{cert.name}</span>
        );
        return (
          <li
            key={cert.name}
            className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 border-b border-border py-3 text-sm"
          >
            {name}
            <span className="font-mono text-xs whitespace-nowrap text-muted tabular-nums">
              {cert.issuer} · {cert.year}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
