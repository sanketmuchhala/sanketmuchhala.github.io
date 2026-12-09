import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CenteredPage } from "@/components/centered-page";
import { SkillGraph } from "@/components/skill-graph";
import {
  parseSkillMap,
  type SkillMapData,
} from "@/data/skill-map";

const description =
  "An explorable, evidence-backed graph of Sanket Muchhala's projects, technologies, capabilities, and experience — generated from public repository data.";

export const metadata: Metadata = {
  title: "Skill Map · Sanket Muchhala",
  description,
  alternates: { canonical: "/skill-map/" },
  openGraph: { title: "Skill Map · Sanket Muchhala", description, url: "/skill-map/" },
};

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
    <CenteredPage>
      <SkillGraph data={data} generated={generated}>
        <SemanticIndex data={data} />
      </SkillGraph>
    </CenteredPage>
  );
}

/** Alphabetical list of technologies and capabilities represented in the map. */
function SemanticIndex({ data }: { data: SkillMapData }) {
  const names = [...new Set(
    data.nodes
      .filter((node) => node.type === "technology" || node.type === "capability")
      .map((node) => node.name),
  )].sort((a, b) => a.localeCompare(b));

  return (
    <ul aria-label="Technologies and skills" className="divide-y divide-border">
      {names.map((name) => (
        <li key={name} className="py-2.5 text-sm text-primary">
          {name}
        </li>
      ))}
    </ul>
  );
}
