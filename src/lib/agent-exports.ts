import { readFileSync } from "node:fs";
import path from "node:path";
import { certifications } from "@/data/certifications";
import { timelineEntries } from "@/data/experience";
import { profile } from "@/data/profile";
import { projectLoc } from "@/data/project-loc";
import { allProjects, building, projectCategories } from "@/data/projects";
import { writing } from "@/data/writing";
import skillGraph from "../../skill-map/data.generated.json";

const site = "https://sanketmuchhala.com";
const url = (path: string) => `${site}${path}`;
const md = (value: string) => value.replace(/[\\`*_{}[\]<>]/g, "\\$&");
const projectHref = (project: (typeof allProjects)[number]) =>
  project.live ?? project.repo ?? `https://github.com/sanketmuchhala?tab=repositories`;
const locText = (id: string) => {
  const data = projectLoc[id];
  return data
    ? `${data.loc.toLocaleString("en-US")} lines of code${Object.keys(data.languages).length ? ` (${Object.entries(data.languages).sort((a,b) => b[1]-a[1]).map(([lang, count]) => `${lang} ${count.toLocaleString("en-US")}`).join(", ")})` : ""}`
    : "Not counted";
};
const projectText = (project: (typeof allProjects)[number]) => {
  const links = [project.live && `[Live](${project.live})`, project.repo && `[Repository](${project.repo})`, ...(project.liveExtra ?? []).map((item) => `[${md(item.label)}](${item.href})`)].filter(Boolean).join(" · ");
  return `### ${md(project.name)}\n\n${project.summary}\n\n- Category: ${projectCategories.find((category) => category.id === project.category)?.label ?? project.category}\n- Domain: ${project.domain}\n- Year: ${project.year ?? "Not specified"}\n- Lines of code: ${locText(project.id)}\n- Stack: ${project.stack.join(", ")}\n- Highlight: ${project.highlight}${links ? `\n- Links: ${links}` : ""}`;
};

const skills = [...new Set([
  ...allProjects.flatMap((project) => project.stack),
  ...skillGraph.nodes.filter((node) => node.type === "technology" || node.type === "capability").map((node) => node.name),
])].sort((a, b) => a.localeCompare(b));

const writingWithContent = writing.map((post) => {
  const file = path.join(process.cwd(), "content/writing", `${post.slug}.html`);
  let body = "";
  try {
    body = readFileSync(file, "utf8")
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  } catch { /* External posts remain discoverable by title and URL. */ }
  return { ...post, body };
});

const work = timelineEntries.filter((entry) => entry.track === "work");
const education = timelineEntries.filter((entry) => entry.track === "education");

export function buildLlmsTxt() {
  const core = [
    ["Home", "/"], ["Projects", "/projects/"], ["Building", "/building/"],
    ["Experience", "/experience/"], ["Skill map", "/skill-map/"],
    ["Certifications", "/certifications/"], ["Writing", "/writing/"],
    ["Resume", "/resume/"], ["Terminal", "/terminal/"],
  ];
  const mirrors = ["/llms-full.txt", "/profile.json", "/projects.md", "/resume.md", "/feed.xml", "/.well-known/agent-card.json"];
  return `# ${profile.name}\n\n> ${profile.role} building applied AI systems, LLM and agent workflows, and practical software tools.\n\n## Key facts\n\n- Location: ${profile.location}\n- Focus: grounded, measurable AI systems integrated into real workflows\n- Contact: [${profile.email}](mailto:${profile.email})\n\n## Core pages\n\n${core.map(([label, path]) => `- [${label}](${url(path!)})`).join("\n")}\n\n## Machine-readable mirrors\n\n${mirrors.map((path) => `- [${path}](${url(path)})`).join("\n")}\n`;
}

export function buildLlmsFullTxt() {
  const nodeGroups = ["capability", "technology", "domain"] as const;
  const capabilities = nodeGroups.map((type) => {
    const nodes = skillGraph.nodes.filter((node) => node.type === type);
    return `### ${type[0].toUpperCase()}${type.slice(1)}\n\n${nodes.map((node) => `- **${md(node.name)}**${node.tier ? ` (${node.tier})` : ""}: ${node.description ?? node.evidenceNote ?? node.provenance ?? "Supported by the projects and experience connected in the skill map."}`).join("\n")}`;
  }).join("\n\n");
  const educationText = education.map((entry) => `- **${entry.title}**, ${entry.org} (${entry.start.slice(0, 4)}–${entry.end?.slice(0, 4) ?? "Present"}). ${entry.points.join(" ")}`).join("\n");
  const experienceText = work.map((entry) => `### ${entry.title} — ${entry.org}\n\n${entry.place} · ${entry.start.slice(0, 7)}–${entry.end?.slice(0, 7) ?? "Present"}\n\n${entry.points.map((point) => `- ${point}`).join("\n")}\n\nStack: ${entry.stack?.join(", ") ?? "Not listed"}`).join("\n\n");
  return `# ${profile.name} — Portfolio dossier\n\n${profile.role} · ${profile.location} · [${profile.email}](mailto:${profile.email})\n\n${profile.intro.map((line) => line.replace(/\*(.*?)\*/g, "$1")).join("\n\n")}\n\n## Positioning\n\n**What does Sanket build?** Applied AI and machine-learning systems, LLM and agent workflows, decision pipelines, and the practical software around them.\n\n**What is the focus?** Systems whose outputs are grounded, measurable, and reviewable by people.\n\n## Links\n\n${Object.entries(profile.links).map(([label, href]) => `- [${label}](${href})`).join("\n")}\n\n## Experience\n\n${experienceText}\n\n## Education\n\n${educationText}\n\n## Certifications\n\n${certifications.map((item) => `- **${item.name}**, ${item.issuer} (${item.year})${item.href ? ` — [credential](${item.href})` : ""}`).join("\n")}\n\n## Active builds\n\n${building.map(projectText).join("\n\n")}\n\n## Projects\n\n${allProjects.map(projectText).join("\n\n")}\n\n## Skills and capabilities\n\n${capabilities}\n\n## Writing\n\n${writingWithContent.map((post) => `### [${post.title}](${url(post.href)})\n\n${post.date} — ${post.description}${post.body ? `\n\n${post.body}` : ""}`).join("\n\n")}\n`;
}

export function buildProfileJson() {
  return {
    basics: { name: profile.name, label: profile.role, email: profile.email, location: { city: profile.location }, summary: profile.intro.map((line) => line.replace(/\*(.*?)\*/g, "$1")).join(" "), url: site, profiles: Object.entries(profile.links).map(([network, href]) => ({ network, url: href })) },
    work: work.map((entry) => ({ name: entry.org, position: entry.title, location: entry.place, startDate: entry.start, endDate: entry.end ?? undefined, summary: entry.points.join(" "), highlights: entry.points, keywords: entry.stack ?? [] })),
    education: education.map((entry) => ({ institution: entry.org, area: entry.title, location: entry.place, startDate: entry.start, endDate: entry.end ?? undefined, summary: entry.points.join(" ") })),
    certificates: certifications.map((item) => ({ name: item.name, issuer: item.issuer, date: String(item.year), url: item.href })),
    skills: skills.map((name) => ({ name })),
    projects: allProjects.map((project) => ({ name: project.name, description: project.summary, highlights: [project.highlight], keywords: project.stack, url: projectHref(project), roles: [project.domain], entity: project.category, date: project.year ? String(project.year) : undefined, code: project.repo, loc: projectLoc[project.id]?.loc })),
    links: profile.links,
    building: building.map((project) => ({ name: project.name, description: project.summary, url: projectHref(project), stack: project.stack })),
    capabilities: skillGraph.nodes.filter((node) => node.type === "capability").map((node) => ({ name: node.name, description: node.description ?? "", evidence: skillGraph.edges.filter((edge) => edge.source === node.id || edge.target === node.id).map((edge) => edge.context ?? edge.evidenceLabel ?? edge.type) })),
    endpoints: ["/llms.txt", "/llms-full.txt", "/profile.json", "/projects.md", "/resume.md", "/feed.xml", "/.well-known/agent-card.json", "/api/frontier-models.json"].map((pathname) => url(pathname)),
  };
}

export function buildProjectsMd() {
  return `# Projects — ${profile.name}\n\n${building.length} active builds and ${allProjects.length} projects.\n\n## Active builds\n\n${building.map(projectText).join("\n\n")}\n\n## Project archive\n\n${projectCategories.filter((category) => category.id !== "all").map((category) => `### ${category.label}\n\n${allProjects.filter((project) => project.category === category.id && !building.some((item) => item.id === project.id)).map(projectText).join("\n\n") || "No projects listed."}`).join("\n\n")}\n`;
}

export function buildResumeMd() {
  return `# ${profile.name}\n\n${profile.role} · ${profile.location} · [${profile.email}](mailto:${profile.email})\n\n${profile.intro.map((line) => line.replace(/\*(.*?)\*/g, "$1")).join("\n\n")}\n\n## Experience\n\n${work.map((entry) => `### ${entry.title} — ${entry.org}\n\n${entry.place} · ${entry.start.slice(0, 7)}–${entry.end?.slice(0, 7) ?? "Present"}\n\n${entry.points.map((point) => `- ${point}`).join("\n")}`).join("\n\n")}\n\n## Education\n\n${education.map((entry) => `- **${entry.title}**, ${entry.org} (${entry.start.slice(0, 4)}–${entry.end?.slice(0, 4) ?? "Present"})`).join("\n")}\n\n## Skills\n\n${skills.join(" · ")}\n\n## Certifications\n\n${certifications.map((item) => `- ${item.name} — ${item.issuer}, ${item.year}`).join("\n")}\n\n## Selected projects\n\n${allProjects.slice(0, 10).map(projectText).join("\n\n")}\n`;
}

function xml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export function buildFeedXml() {
  const self = url("/feed.xml");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(profile.name)} — Writing</title><link>${site}/writing/</link><description>Writing by ${xml(profile.name)}.</description><language>en-us</language><atom:link href="${self}" rel="self" type="application/rss+xml"/>${writing.map((post) => `<item><title>${xml(post.title)}</title><link>${xml(url(post.href))}</link><guid isPermaLink="true">${xml(url(post.href))}</guid><description>${xml(post.description)}</description><pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`;
}

