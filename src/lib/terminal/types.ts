export interface Evidence {
  id: string;
  label: string;
  url?: string;
  kind: 'project' | 'experience';
  detail?: string;
}

export interface Project {
  /** Original skill-map identifier; aliases offer shorter terminal commands. */
  id: string;
  name: string;
  description: string;
  tags: string[];
  stack: string[];
  architecture?: string;
  repository?: string;
  demo?: string;
  url?: string;
  skills: string[];
  aliases: string[];
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  aliases: string[];
  evidence: Evidence[];
}

export interface Experience {
  id: string;
  role: string;
  organization: string;
  period: string;
  description: string;
  url?: string;
  skills: string[];
}

export interface Relationship {
  source: string;
  target: string;
  label: string;
  evidenceUrl?: string;
  context?: string;
}

export interface PortfolioLink {
  id: string;
  label: string;
  url: string;
}

export interface Portfolio {
  person: { name: string; role: string; intro: string; focus: string[] };
  projects: Project[];
  skills: Skill[];
  experience: Experience[];
  relationships: Relationship[];
  links: PortfolioLink[];
  provenance: {
    source: string;
    graphGeneratedAt: string;
    graphSha256: string;
    legacyGraphSha256?: string;
    homepageSha256: string;
    resumeSha256: string;
    policy: string;
  };
}
