// Builds the standalone /skill-map/ page into public/skill-map/.
//
// Source of truth stays in skill-map/: index.html (page template with its own
// styles and markup), graph.js (renderer), and data.generated.json (output of
// scripts/build_skill_map.py). This script strips the template's front matter,
// replaces the template-language text summary with HTML generated from the
// graph data, wraps it in a standalone document, and copies the assets.
//
// Runs automatically before `npm run dev` and `npm run build`.

import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "skill-map");
const outDir = path.join(root, "public", "skill-map");

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const template = await readFile(path.join(srcDir, "index.html"), "utf8");
const graphJs = await readFile(path.join(srcDir, "graph.js"));
const dataRaw = await readFile(path.join(srcDir, "data.generated.json"));
const data = JSON.parse(dataRaw.toString("utf8"));

// Front matter: title + description for <head>.
const fm = template.match(/^---\n([\s\S]*?)\n---\n/);
if (!fm) throw new Error("skill-map/index.html: front matter not found");
const meta = Object.fromEntries(
  fm[1]
    .split("\n")
    .map((line) => line.match(/^(\w+):\s*"?(.*?)"?\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
let body = template.slice(fm[0].length);

// Replace the template-language summary section with generated HTML.
const sectionStart = body.indexOf('<section class="eco-seo-fallback"');
const sectionEnd = body.indexOf("</section>", sectionStart);
if (sectionStart < 0 || sectionEnd < 0) {
  throw new Error("skill-map/index.html: SEO fallback section not found");
}
body =
  body.slice(0, sectionStart) +
  renderFallback(data) +
  body.slice(sectionEnd + "</section>".length);

// Drop the template's script tail; the standalone document adds its own.
const scriptsStart = body.indexOf('<script src="https://d3js.org/d3.v7.min.js">');
if (scriptsStart < 0) throw new Error("skill-map/index.html: script tail not found");
body = body.slice(0, scriptsStart).trimEnd();

if (/\{%|\{\{/.test(body)) {
  throw new Error("skill-map/index.html: unhandled template tags remain");
}

// Content hashes bust caches whenever the script or data change.
const hash = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 10);
const graphUrl = `/skill-map/graph.js?v=${hash(graphJs)}`;
const dataUrl = `/skill-map/data.generated.json?v=${hash(dataRaw)}`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)} · Sanket Muchhala</title>
<meta name="description" content="${esc(meta.description)}">
<link rel="canonical" href="https://sanketmuchhala.com/skill-map/">
<meta property="og:title" content="${esc(meta.title)} · Sanket Muchhala">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="https://sanketmuchhala.com/skill-map/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300;12..96,400;12..96,500;12..96,600;12..96,700&display=swap" rel="stylesheet">
<style>
  :root { --nav-height: 44px; }
  body { margin: 0; }
  .sm-topbar {
    position: fixed; inset: 0 0 auto 0; height: var(--nav-height); z-index: 2;
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 20px; background: #000; border-bottom: 1px solid #1c1c1f;
    font: 13px/1 ui-sans-serif, system-ui, sans-serif;
  }
  .sm-topbar a { color: #a1a1aa; text-decoration: none; }
  .sm-topbar a:hover, .sm-topbar a:focus-visible { color: #f4f4f5; }
  .sm-topbar a:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
</style>
</head>
<body>
<nav class="sm-topbar" aria-label="Site">
  <a href="/">&larr; Sanket Muchhala</a>
  <a href="/#projects">Projects</a>
</nav>
${body}

<script src="https://d3js.org/d3.v7.min.js"></script>
<script>window.ECOSYSTEM_DATA_URL = '${dataUrl}';</script>
<script src="${graphUrl}"></script>
</body>
</html>
`;

await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, "index.html"), html);
await copyFile(path.join(srcDir, "graph.js"), path.join(outDir, "graph.js"));
await copyFile(
  path.join(srcDir, "data.generated.json"),
  path.join(outDir, "data.generated.json"),
);
console.log("skill-map: wrote public/skill-map/");

function renderFallback({ nodes = [], edges = [] }) {
  const byType = (t) => nodes.filter((n) => n.type === t);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const capabilities = byType("capability");
  const projects = byType("project").sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  const technologies = byType("technology").sort((a, b) => a.name.localeCompare(b.name));
  const domains = byType("domain");
  const experience = byType("experience");

  const capHtml = capabilities
    .map((cap) => {
      const items = edges
        .filter(
          (e) =>
            e.target === cap.id && (e.type === "IMPLEMENTS" || e.type === "DEMONSTRATES"),
        )
        .map((e) => {
          const src = byId.get(e.source);
          if (!src) return "";
          return `<li>${esc(src.name)}${e.context ? ` — ${esc(e.context)}` : ""}</li>`;
        })
        .join("");
      return `<h3>${esc(cap.name)}</h3>\n    <p>${esc(cap.description)}</p>\n    <ul>${items}</ul>`;
    })
    .join("\n    ");

  const projHtml = projects
    .map((p) => {
      const fork =
        p.origin === "fork"
          ? ` (fork of ${esc(p.upstream)}; contribution: ${esc(p.contributionNote)})`
          : "";
      return `<li><strong>${esc(p.name)}</strong> — ${esc(p.description)}${fork}</li>`;
    })
    .join("");

  const expHtml = experience
    .map(
      (x) =>
        `<li><strong>${esc(x.name)}</strong> — ${esc(x.role)}, ${esc(x.period)}. ${esc(x.description)}</li>`,
    )
    .join("");

  return `<section class="eco-seo-fallback" aria-label="Text summary of the engineering knowledge graph">
    <h1>Sanket Muchhala — Engineering Knowledge Graph</h1>
    <p>${capabilities.length} engineering capabilities, proven across ${projects.length} projects and
    ${experience.length} professional roles, implemented with ${technologies.length} technologies
    across ${domains.length} domains. Generated from public repository evidence.</p>

    <h2>Capabilities</h2>
    ${capHtml}

    <h2>Projects</h2>
    <ul>${projHtml}</ul>

    <h2>Experience</h2>
    <ul>${expHtml}</ul>

    <h2>Domains</h2>
    <ul>${domains.map((d) => `<li>${esc(d.name)}</li>`).join("")}</ul>

    <h2>Technologies</h2>
    <ul>${technologies.map((t) => `<li>${esc(t.name)}</li>`).join("")}</ul>
  </section>`;
}
