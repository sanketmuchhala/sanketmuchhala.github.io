import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CenteredPage } from "@/components/centered-page";
import { SkillGraph } from "@/components/skill-graph";
import Link from "next/link";
import { allProjects, projects } from "@/data/projects";
import {
  parseSkillMap,
  type SkillMapData,
  type SkillNode,
} from "@/data/skill-map";

const description =
  "An explorable, evidence-backed graph of Sanket Muchhala's projects, technologies, capabilities, and experience — generated from public repository data.";

export const metadata: Metadata = pageMetadata(
  "Skill Map · Sanket Muchhala",
  description,
  "/skill-map/",
);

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

/* ---------- Text index ---------- */

const repoName = (url: string) => url.replace(/\/+$/, "").split("/").pop()!.toLowerCase();

/** Skill-map project node id → where to read about it on this site. */
function projectHrefs(data: SkillMapData) {
  const pages = new Map<string, string>();
  for (const p of allProjects) {
    if (!p.repo) continue;
    const onBuilding = !projects.includes(p);
    pages.set(repoName(p.repo), onBuilding ? `/building/#${p.id}` : `/projects/${p.id}/`);
  }
  const byNode = new Map(data.nodes.map((n) => [n.id, n]));
  const hrefs = new Map<string, string>();
  for (const e of data.edges) {
    if (e.type !== "HAS_REPOSITORY") continue;
    const repo = byNode.get(e.target);
    if (!repo?.url) continue;
    const fallback = (repo.homepage ?? repo.url).replace(
      /^http:\/\/sanketmuchhala\.com\b/i,
      "https://sanketmuchhala.com",
    );
    hrefs.set(e.source, pages.get(repoName(repo.url)) ?? fallback);
  }
  return hrefs;
}

const sectionHeading = "font-mono text-[11px] uppercase tracking-[0.14em] text-muted";
const itemName = "text-sm font-medium text-primary";
const itemBody = "mt-0.5 text-[13px] leading-6 text-secondary";
const linkClass = "underline decoration-border underline-offset-4 hover:decoration-secondary";
const byName = (a: SkillNode, b: SkillNode) => a.name.localeCompare(b.name);
const names = (nodes: SkillNode[]) =>
  [...new Set(nodes.map((n) => n.name))].sort((a, b) => a.localeCompare(b)).join(", ");

function ProjectLink({ node, href }: { node: SkillNode; href?: string }) {
  if (!href) return <>{node.name}</>;
  return href.startsWith("/") ? (
    <Link href={href} className={linkClass}>
      {node.name}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {node.name}
    </a>
  );
}

function ProjectList({ nodes, hrefs }: { nodes: SkillNode[]; hrefs: Map<string, string> }) {
  return (
    <>
      {[...nodes].sort(byName).map((n, i) => (
        <span key={n.id}>
          {i ? ", " : ""}
          <ProjectLink node={n} href={hrefs.get(n.id)} />
        </span>
      ))}
    </>
  );
}

/**
 * The map as text: capabilities with the projects that show them, roles,
 * domains, projects, and technologies. It is the graph's list view, and
 * the version crawlers, assistants, and screen readers get.
 */
function SemanticIndex({ data }: { data: SkillMapData }) {
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const hrefs = projectHrefs(data);
  const of = (type: SkillNode["type"]) => data.nodes.filter((n) => n.type === type).sort(byName);
  const outgoing = (source: string, type: string) =>
    data.edges
      .filter((e) => e.source === source && e.type === type)
      .map((e) => byId.get(e.target))
      .filter((n): n is SkillNode => Boolean(n));
  const incoming = (target: string, type: string, from: SkillNode["type"]) =>
    data.edges
      .filter((e) => e.target === target && e.type === type)
      .map((e) => byId.get(e.source))
      .filter((n): n is SkillNode => n?.type === from);

  const technologies = of("technology");
  const techCategories = [...new Set(technologies.map((t) => t.category ?? "other"))].sort();

  return (
    <div className="space-y-8">
      <section aria-labelledby="idx-capabilities">
        <h2 id="idx-capabilities" className={sectionHeading}>
          Capabilities
        </h2>
        <ul className="mt-2 divide-y divide-border">
          {of("capability").map((cap) => {
            const shownIn = incoming(cap.id, "IMPLEMENTS", "project");
            const roles = incoming(cap.id, "DEMONSTRATES", "experience");
            const tools = outgoing(cap.id, "IMPLEMENTED_WITH");
            return (
              <li key={cap.id} className="py-2.5">
                <h3 className={itemName}>{cap.name}</h3>
                {cap.description ? <p className={itemBody}>{cap.description}</p> : null}
                {tools.length ? <p className={itemBody}>Built with {names(tools)}.</p> : null}
                {shownIn.length ? (
                  <p className={itemBody}>
                    Shown in <ProjectList nodes={shownIn} hrefs={hrefs} />.
                  </p>
                ) : null}
                {roles.length ? <p className={itemBody}>Used at work: {names(roles)}.</p> : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="idx-experience">
        <h2 id="idx-experience" className={sectionHeading}>
          Experience
        </h2>
        <ul className="mt-2 divide-y divide-border">
          {of("experience").map((role) => {
            const tools = outgoing(role.id, "USED");
            return (
              <li key={role.id} className="py-2.5">
                <h3 className={itemName}>
                  {role.role ? `${role.role}, ` : ""}
                  {role.name}
                </h3>
                {role.period ? <p className="font-mono text-[11px] text-muted">{role.period}</p> : null}
                {role.description ? <p className={itemBody}>{role.description}</p> : null}
                {tools.length ? <p className={itemBody}>Technologies: {names(tools)}.</p> : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="idx-domains">
        <h2 id="idx-domains" className={sectionHeading}>
          Domains
        </h2>
        <ul className="mt-2 divide-y divide-border">
          {of("domain").map((dom) => {
            const inProjects = incoming(dom.id, "TARGETS_DOMAIN", "project");
            const atWork = incoming(dom.id, "TARGETS_DOMAIN", "experience");
            return (
              <li key={dom.id} className="py-2.5">
                <h3 className={itemName}>{dom.name}</h3>
                {inProjects.length ? (
                  <p className={itemBody}>
                    Projects: <ProjectList nodes={inProjects} hrefs={hrefs} />.
                  </p>
                ) : null}
                {atWork.length ? <p className={itemBody}>At work: {names(atWork)}.</p> : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="idx-projects">
        <h2 id="idx-projects" className={sectionHeading}>
          Projects
        </h2>
        <ul className="mt-2 divide-y divide-border">
          {of("project").map((project) => {
            const tools = outgoing(project.id, "USES");
            const caps = outgoing(project.id, "IMPLEMENTS");
            return (
              <li key={project.id} className="py-2.5">
                <h3 className={itemName}>
                  <ProjectLink node={project} href={hrefs.get(project.id)} />
                </h3>
                {project.description ? <p className={itemBody}>{project.description}</p> : null}
                {caps.length ? <p className={itemBody}>Capabilities: {names(caps)}.</p> : null}
                {tools.length ? <p className={itemBody}>Technologies: {names(tools)}.</p> : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="idx-technologies">
        <h2 id="idx-technologies" className={sectionHeading}>
          Technologies
        </h2>
        <dl className="mt-2 divide-y divide-border">
          {techCategories.map((category) => (
            <div key={category} className="py-2.5">
              <dt className={`${itemName} capitalize`}>{category}</dt>
              <dd className={itemBody}>
                {names(technologies.filter((t) => (t.category ?? "other") === category))}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
