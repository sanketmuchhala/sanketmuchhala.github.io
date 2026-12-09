import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CenteredPage } from "@/components/centered-page";
import { SkillGraph } from "@/components/skill-graph";
import {
  nodeTypeLabel,
  parseSkillMap,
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
  const generated = new Date(data.generated_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return (
    <CenteredPage compact>
      <SkillGraph data={data} generated={generated}>
        <SemanticIndex data={data} />
      </SkillGraph>
    </CenteredPage>
  );
}

/** Text version of the graph: every node, grouped by type, with links. */
function SemanticIndex({ data }: { data: SkillMapData }) {
  return (
    <section aria-labelledby="index-heading" className="space-y-5">
      <h2 id="index-heading" className="sr-only">
        Text index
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
