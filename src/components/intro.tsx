import { introLinks, profile } from "@/data/profile";
import { TextLink } from "./text-link";

export function Intro() {
  return (
    <section aria-label="Introduction" className="space-y-5">
      <h1 className="sr-only">{profile.name}</h1>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">
        {profile.role}
      </p>
      <div className="space-y-4 text-[15px] leading-7 text-secondary">
        {profile.intro.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-primary">
        {introLinks.map((link) => (
          <li key={link.label}>
            <TextLink href={link.href}>{link.label}</TextLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
