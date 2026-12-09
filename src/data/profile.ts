export type ExternalLink = {
  label: string;
  href: string;
};

export type Space = {
  /** Display address, shown in monospace. */
  address: string;
  href: string;
  description: string;
};

export const profile = {
  name: "Sanket Muchhala",
  role: "AI/ML Engineer",
  intro: [
    "I'm an AI/ML engineer who builds applied AI systems: LLM and agent workflows, decision pipelines, and the practical tools around them.",
    "Most of my work lives at the line between a model and a real process, where outputs need to be grounded, measurable, and reviewable by people.",
  ],
  email: "sanketmuchhala1@gmail.com",
  links: {
    github: "https://github.com/sanketmuchhala",
    linkedin: "https://linkedin.com/in/sanketmuchhala",
    // TODO: resume.sanketmuchhala.com does not resolve yet. The existing
    // resume page is served at /resume/ until the subdomain is set up.
    resume: "https://resume.sanketmuchhala.com",
    terminal: "https://terminal.sanketmuchhala.com",
    skillMap: "https://sanketmuchhala.com/skill-map/",
  },
} as const;

/** Inline utility links shown under the intro. */
export const introLinks: ExternalLink[] = [
  { label: "GitHub", href: profile.links.github },
  { label: "Resume", href: profile.links.resume },
  { label: "Terminal", href: profile.links.terminal },
  { label: "Skill Map", href: profile.links.skillMap },
  { label: "LinkedIn", href: profile.links.linkedin },
  { label: "Email", href: `mailto:${profile.email}` },
];

/** Deeper standalone experiences, kept off the homepage itself. */
export const spaces: Space[] = [
  {
    address: "terminal.sanketmuchhala.com",
    href: profile.links.terminal,
    description: "Interactive terminal interface",
  },
  {
    address: "sanketmuchhala.com/skill-map",
    href: "/skill-map/",
    description: "Interactive systems and skills graph",
  },
  {
    address: "resume.sanketmuchhala.com",
    href: profile.links.resume,
    description: "Structured resume",
  },
];
