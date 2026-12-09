import snapshot from "./portfolio.json";
import { profile } from "@/data/profile";
import type { Portfolio, PortfolioLink } from "./types";

const raw = snapshot as Portfolio;

/**
 * Destinations this site serves itself, or whose canonical value lives in
 * the site profile. They replace the snapshot's copies so the terminal and
 * the rest of the site never disagree.
 */
const siteLinks: Record<string, string> = {
  portfolio: "/",
  projects: "/projects/",
  "skill-map": "/skill-map/",
  resume: "/resume/",
  "resume-pdf": "/Sanket_Muchhala_Resume.pdf",
  github: profile.links.github,
  linkedin: profile.links.linkedin,
  email: `mailto:${profile.email}`,
};

/** Static snapshot of the shared portfolio graph, with this site's links. */
export const portfolio: Portfolio = {
  ...raw,
  links: raw.links.map(
    (link): PortfolioLink => ({ ...link, url: siteLinks[link.id] ?? link.url }),
  ),
};
