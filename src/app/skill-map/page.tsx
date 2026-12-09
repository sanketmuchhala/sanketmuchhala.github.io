import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SkillGraph } from "@/components/skill-graph";
import {
  nodeTypeLabel,
  parseSkillMap,
  views,
  type SkillMapData,
  type SkillNode,
  type SkillNodeType,
} from "@/data/skill-map";

const description =
  "An explorable, evidence-backed graph of Sanket Muchhala's projects, technologies, capabilities, and experience — generated from public repository data.";

export const metadata: Metadata = {
  title: "Skill Map · Sanket Muchhala",
  description,
  alternates: { canonical: "/skill-map/" },
  openGraph: { title: "Skill Map · Sanket Muchhala", description, url: "/skill-map/" },
};

const typeOrder: SkillNodeType[] = [
  "experience",
  "project",
  "capability",
  "domain",
  "technology",
  "repository",
];

function nodeHref(node: SkillNode) {
  return node.homepage ?? node.url ?? `?node=${encodeURIComponent(node.id)}`;
}

export default async function SkillMapPage() {
  const raw = await readFile(
    path.join(process.cwd(), "skill-map", "data.generated.json"),
    "utf8",
  );
  const data = parseSkillMap(JSON.parse(raw));
  const { nodes, edges, story_modes: stories } = data;
  const generated = new Date(data.generated_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const coreCount = nodes.filter((n) => n.tier === "core").length;

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 outline-none sm:py-14"
    >
      <div className="page-enter space-y-10">
        <SkillGraph data={data} />

        <header className="space-y-2 border-b border-border pb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-sm font-medium text-primary">Skill Map</h1>
            <span className="font-mono text-xs text-muted tabular-nums">
              {nodes.length} nodes · {edges.length} edges · {coreCount} core
            </span>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-secondary">{description}</p>
          <p className="font-mono text-[11px] text-muted">
            Evidence-backed · generated {generated} ·{" "}
            {views.map((v) => v.label.toLowerCase()).join(" / ")} tiers
          </p>
        </header>

        <section aria-labelledby="stories-heading" className="space-y-3">
          <h2 id="stories-heading" className="font-mono text-xs uppercase tracking-widest text-muted">
            Stories
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {stories.map((story) => (
              <li key={story.id}>
                <a
                  href={`?story=${story.id}`}
                  className="group block rounded-lg border border-border px-4 py-3 transition-colors hover:border-secondary"
                >
                  <span className="text-sm font-medium text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                    {story.name}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-sm leading-5 text-secondary">
                    {story.description.trim()}
                  </span>
                  <span className="mt-2 block font-mono text-[11px] text-muted tabular-nums">
                    {story.node_ids.length} stops
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <details className="group">
          <summary className="cursor-pointer list-none font-mono text-xs uppercase tracking-widest text-muted transition-colors hover:text-secondary">
            Text index
            <span className="ml-2 text-muted/60 transition-transform group-open:rotate-90">→</span>
          </summary>
          <div className="pt-4">
            <SemanticIndex data={data} />
          </div>
        </details>
      </div>
    </main>
  );
}

/** Text version of the graph: every node, grouped by type, with links. */
function SemanticIndex({ data }: { data: SkillMapData }) {
  const nodes = data.nodes;
  return (
    <section aria-labelledby="index-heading" className="space-y-6">
      <h2 id="index-heading" className="font-mono text-xs uppercase tracking-widest text-muted">
        Index
      </h2>
      {typeOrder.map((type) => {
        const nodes = data.nodes.filter((n) => n.type === type);
        if (nodes.length === 0) return null;
        return (
          <div key={type}>
            <h3 className="text-sm font-medium text-primary">
              {nodeTypeLabel[type]}
              <span className="ml-2 font-mono text-xs text-muted tabular-nums">
                {nodes.length}
              </span>
            </h3>
            <ul className="mt-2 flex flex-wrap gap-x-2 gap-y-1.5">
              {nodes.map((node) => {
                const external = Boolean(node.homepage ?? node.url);
                return (
                  <li key={node.id}>
                    <a
                      href={nodeHref(node)}
                      {...(external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="rounded-md border border-border px-2 py-1 text-xs text-secondary transition-colors hover:text-primary"
                    >
                      {node.name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
