/**
 * Typed view over the generated knowledge graph. The graph itself is
 * produced offline by scripts/build_skill_map.py into
 * skill-map/data.generated.json; the page loads it at build time and
 * passes plain arrays down (Maps stay client-side derivations).
 */

export type SkillNodeType =
  | "project"
  | "repository"
  | "technology"
  | "capability"
  | "domain"
  | "experience";

export type SkillTier = "core" | "extended" | "deep";

export type SkillNode = {
  id: string;
  type: SkillNodeType;
  name: string;
  tier: SkillTier;
  description?: string;
  category?: string;
  rank?: number;
  url?: string;
  homepage?: string;
  role?: string;
  period?: string;
  primaryLanguage?: string;
  createdAt?: string;
  updatedAt?: string;
  origin?: string;
  upstream?: string;
  isFork?: boolean;
  contributionNote?: string;
  evidenceNote?: string;
  provenance?: string;
  aliases?: string[];
  substantiallyModified?: boolean;
};

export type SkillEdgeEvidence = { type: string; source: string }[];

export type SkillEdge = {
  source: string;
  target: string;
  type: string;
  context?: string;
  evidenceLabel?: string;
  provenance?: string;
  evidence?: SkillEdgeEvidence;
};

export type StoryMode = {
  id: string;
  name: string;
  description: string;
  node_ids: string[];
};

export type SkillMapData = {
  version: number;
  generated_at: string;
  nodes: SkillNode[];
  edges: SkillEdge[];
  story_modes: StoryMode[];
};

export function parseSkillMap(raw: unknown): SkillMapData {
  return raw as SkillMapData;
}

/** Edge lists per node, for focus highlighting and the detail panel. */
export function buildAdjacency(edges: SkillEdge[]) {
  const adjacency = new Map<string, { edge: SkillEdge; other: string }[]>();
  for (const edge of edges) {
    const fwd = adjacency.get(edge.source) ?? [];
    fwd.push({ edge, other: edge.target });
    adjacency.set(edge.source, fwd);
    const back = adjacency.get(edge.target) ?? [];
    back.push({ edge, other: edge.source });
    adjacency.set(edge.target, back);
  }
  return adjacency;
}

export type ViewId = "core" | "full" | "technical";

export const views: { id: ViewId; label: string; tiers: ReadonlySet<SkillTier> }[] = [
  { id: "core", label: "Core", tiers: new Set(["core"]) },
  { id: "full", label: "Full", tiers: new Set(["core", "extended"]) },
  {
    id: "technical",
    label: "Technical",
    tiers: new Set(["core", "extended", "deep"]),
  },
];

export type FilterId =
  | "all"
  | "capability"
  | "project"
  | "domain"
  | "experience"
  | "language"
  | "ai"
  | "data"
  | "cloud"
  | "tool";

export const filters: { id: FilterId; label: string; pred: (n: SkillNode) => boolean }[] = [
  { id: "all", label: "All", pred: () => true },
  { id: "capability", label: "Capabilities", pred: (n) => n.type === "capability" },
  { id: "project", label: "Projects", pred: (n) => n.type === "project" },
  { id: "domain", label: "Domains", pred: (n) => n.type === "domain" },
  { id: "experience", label: "Experience", pred: (n) => n.type === "experience" },
  {
    id: "language",
    label: "Languages",
    pred: (n) => n.type === "technology" && n.category === "language",
  },
  {
    id: "ai",
    label: "AI",
    pred: (n) =>
      n.type === "technology" &&
      (n.category === "ai-framework" || n.category === "model-provider"),
  },
  {
    id: "data",
    label: "Data",
    pred: (n) =>
      n.type === "technology" &&
      (n.category === "framework" || n.category === "database"),
  },
  {
    id: "cloud",
    label: "Cloud",
    pred: (n) =>
      n.type === "technology" &&
      (n.category === "cloud" || n.category === "infrastructure"),
  },
  {
    id: "tool",
    label: "Tools",
    pred: (n) =>
      n.type === "technology" &&
      (n.category === "dev-tooling" || n.category === "visualization"),
  },
];

export const nodeTypeLabel: Record<SkillNodeType, string> = {
  project: "Project",
  repository: "Repository",
  technology: "Technology",
  capability: "Capability",
  domain: "Domain",
  experience: "Experience",
};

/** Subjects anchor the graph: everything else attaches to them. */
export const isSubject = (n: SkillNode) =>
  n.type === "project" || n.type === "experience";

/** Deterministic pseudo-random from a string, for stable initial layouts. */
export function hashSeed(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}
