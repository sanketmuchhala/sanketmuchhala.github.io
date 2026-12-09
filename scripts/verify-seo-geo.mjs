#!/usr/bin/env node
/**
 * Automated SEO, GEO & AI-Agent Visibility verification gate for sanketmuchhala.com.
 *
 * Runs against the Next.js static export directory (`out/` by default) with zero
 * external dependencies.
 *
 * Usage:
 *   node scripts/verify-seo-geo.mjs              # strict CI gate (all slices required)
 *   node scripts/verify-seo-geo.mjs --baseline   # baseline mode (unmerged slices warn only)
 *   node scripts/verify-seo-geo.mjs --out out    # custom static export directory
 *   node scripts/verify-seo-geo.mjs --json       # machine-readable JSON output
 */

import fs from "node:fs";
import path from "node:path";

const SITE_URL = "https://sanketmuchhala.com";
const EXPECTED_EMAIL = "sanketmuchhala1@gmail.com";

/** Sibling GitHub Pages project repositories hosted under sanketmuchhala.com/<repo>/ */
const EXTERNAL_SAME_ORIGIN_PREFIXES = [
  "/rtx-tracker/",
  "/claudos/",
  "/AI-System-Design-Generator/",
  "/Customize-Resume/",
];

const args = process.argv.slice(2);
const BASELINE_MODE = args.includes("--baseline");
const JSON_OUTPUT = args.includes("--json");
const outArgIdx = args.indexOf("--out");
const OUT_DIR = path.resolve(
  process.cwd(),
  outArgIdx !== -1 && args[outArgIdx + 1] ? args[outArgIdx + 1] : "out",
);

/**
 * Slices:
 * - core: always enforced (even in --baseline mode)
 * - claude: deep SEO content recovery & crawlable SSR HTML
 * - codex: AI agent & machine-readable hidden files
 * - kimi: technical SEO, rich Schema.org @graph JSON-LD, GEO & robots controls
 * - integration: cross-branch glue wired during final merge
 */
const results = [];

function record(slice, name, ok, detail = "") {
  const status = ok ? "PASS" : BASELINE_MODE && slice !== "core" ? "WARN" : "FAIL";
  results.push({ slice, name, status, detail });
}

function statSafe(filePath) {
  try {
    return fs.lstatSync(filePath);
  } catch {
    return null;
  }
}

function readTextSafe(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function walkFiles(dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html) {
  return decodeHtmlEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function parseAttributes(tag) {
  const attrs = {};
  const re = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m;
  while ((m = re.exec(tag)) !== null) {
    attrs[m[1].toLowerCase()] = decodeHtmlEntities(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
}

function getMetaTags(html) {
  const metas = [];
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    metas.push(parseAttributes(m[0]));
  }
  return metas;
}

function getLinkTags(html) {
  const links = [];
  const re = /<link\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    links.push(parseAttributes(m[0]));
  }
  return links;
}

function getTitle(html) {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decodeHtmlEntities(m[1]).replace(/\s+/g, " ").trim() : "";
}

function getH1Texts(html) {
  const out = [];
  const re = /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[1]);
    if (text) out.push(text);
  }
  return out;
}

function getJsonLdBlocks(html) {
  const blocks = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = parseAttributes(m[1]);
    if ((attrs.type || "").toLowerCase().trim() === "application/ld+json") {
      blocks.push(m[2]);
    }
  }
  return blocks;
}

function getAnchorHrefs(html) {
  const hrefs = [];
  const re = /<a\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = parseAttributes(m[0]);
    if (attrs.href !== undefined) hrefs.push(attrs.href);
  }
  return hrefs;
}

function routePathFromHtmlFile(relPath) {
  const normalized = relPath.split(path.sep).join("/");
  if (normalized === "index.html") return "/";
  if (normalized.endsWith("/index.html")) {
    return `/${normalized.slice(0, -"/index.html".length)}/`;
  }
  return `/${normalized}`;
}

function isNextInternalErrorPage(relPath) {
  const normalized = relPath.split(path.sep).join("/");
  return (
    normalized === "404.html" ||
    normalized === "404/index.html" ||
    normalized === "_not-found.html" ||
    normalized === "_not-found/index.html" ||
    normalized.startsWith("_next/")
  );
}

function resolveOutTarget(urlPath) {
  const clean = urlPath.split("#")[0].split("?")[0];
  if (!clean || clean === "/") {
    const st = statSafe(path.join(OUT_DIR, "index.html"));
    return Boolean(st && st.isFile());
  }
  const rel = clean.replace(/^\/+/, "");
  const exact = path.join(OUT_DIR, rel);
  const stExact = statSafe(exact);
  if (stExact && stExact.isFile()) return true;
  const asIndex = path.join(OUT_DIR, rel, "index.html");
  const stIndex = statSafe(asIndex);
  if (stIndex && stIndex.isFile()) return true;
  return false;
}

/**
 * Lightweight source-data extractors so assertions stay synced with src/data/*.ts
 * without requiring a TypeScript transpiler at runtime.
 */
function loadProjectsFromSource() {
  const src = readTextSafe(path.join(process.cwd(), "src/data/projects.ts"));
  if (!src) return [];
  const start = src.indexOf("export const projects:");
  if (start === -1) return [];
  const end = src.indexOf("export const building:", start);
  const slice = end === -1 ? src.slice(start) : src.slice(start, end);
  const items = [];
  const re = /\{\s*\n\s*id:\s*"([^"]+)",\s*\n\s*name:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(slice)) !== null) {
    items.push({ id: m[1], name: m[2] });
  }
  return items;
}

function loadExperienceFromSource() {
  const src = readTextSafe(path.join(process.cwd(), "src/data/experience.ts"));
  if (!src) return [];
  const marker = src.indexOf("export const timelineEntries:");
  if (marker === -1) return [];
  const slice = src.slice(marker);
  const items = [];
  const re =
    /id:\s*"([^"]+)",[\s\S]*?title:\s*"([^"]+)",[\s\S]*?org:\s*"([^"]+)",[\s\S]*?points:\s*\[\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(slice)) !== null) {
    items.push({ id: m[1], title: m[2], org: m[3], firstPoint: m[4] });
  }
  return items;
}

function loadCapabilitiesFromSkillMap() {
  const raw = readTextSafe(path.join(process.cwd(), "skill-map/data.generated.json"));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return (parsed.nodes || []).filter((n) => n.type === "capability");
  } catch {
    return [];
  }
}

function collectJsonLdNodes(parsed) {
  const nodes = [];
  if (Array.isArray(parsed)) {
    for (const item of parsed) nodes.push(...collectJsonLdNodes(item));
  } else if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed["@graph"])) {
      for (const item of parsed["@graph"]) {
        if (item && typeof item === "object") nodes.push(item);
      }
    } else {
      nodes.push(parsed);
    }
  }
  return nodes;
}

function hasType(node, expectedType) {
  const t = node?.["@type"];
  if (Array.isArray(t)) return t.includes(expectedType);
  return t === expectedType;
}

function checkRegularFile(slice, relPath, { allowEmpty = false, validate } = {}) {
  const full = path.join(OUT_DIR, relPath);
  const st = statSafe(full);
  if (!st) {
    record(slice, `file:${relPath}`, false, "missing in out/");
    return null;
  }
  if (st.isDirectory()) {
    record(
      slice,
      `file:${relPath}`,
      false,
      "emitted as directory instead of file (trailingSlash: true pitfall)",
    );
    return null;
  }
  if (!st.isFile()) {
    record(slice, `file:${relPath}`, false, "not a regular file");
    return null;
  }
  const content = readTextSafe(full) ?? "";
  if (!allowEmpty && content.trim().length === 0) {
    record(slice, `file:${relPath}`, false, "file is empty");
    return content;
  }
  if (validate) {
    const err = validate(content);
    record(slice, `file:${relPath}`, !err, err || `${content.length} bytes`);
  } else {
    record(slice, `file:${relPath}`, true, `${content.length} bytes`);
  }
  return content;
}

// ---------------------------------------------------------------------------
// 0. Output directory presence
// ---------------------------------------------------------------------------
const outStat = statSafe(OUT_DIR);
if (!outStat || !outStat.isDirectory()) {
  console.error(
    `[verify-seo-geo] Static export directory not found: ${OUT_DIR}\nRun \`npm run build\` first.`,
  );
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. Core hosting & static export artifacts
// ---------------------------------------------------------------------------
checkRegularFile("core", "CNAME", {
  validate: (txt) => (txt.trim() === "sanketmuchhala.com" ? "" : `unexpected CNAME: ${txt.trim()}`),
});
checkRegularFile("core", ".nojekyll", { allowEmpty: true });

const robotsTxt = checkRegularFile("core", "robots.txt", {
  validate: (txt) => {
    if (!/Sitemap:\s*https:\/\/sanketmuchhala\.com\/sitemap\.xml/i.test(txt)) {
      return "missing Sitemap directive for https://sanketmuchhala.com/sitemap.xml";
    }
    if (!/User-Agent:\s*\*/i.test(txt)) {
      return "missing wildcard User-Agent: * rule";
    }
    return "";
  },
});

const sitemapXml = checkRegularFile("core", "sitemap.xml", {
  validate: (txt) => {
    if (!txt.includes("<urlset") || !txt.includes("<loc>")) {
      return "missing <urlset> or <loc> entries";
    }
    return "";
  },
});

checkRegularFile("core", "manifest.webmanifest", {
  validate: (txt) => {
    try {
      const m = JSON.parse(txt);
      if (!m.name || !m.start_url || !Array.isArray(m.icons) || m.icons.length === 0) {
        return "manifest missing name, start_url, or icons";
      }
      for (const icon of m.icons) {
        if (icon.src && icon.src.startsWith("/") && !resolveOutTarget(icon.src)) {
          return `manifest icon missing in out/: ${icon.src}`;
        }
      }
      return "";
    } catch (err) {
      return `invalid JSON: ${err.message}`;
    }
  },
});

checkRegularFile("core", "api/frontier-models.json", {
  validate: (txt) => {
    try {
      JSON.parse(txt);
      return "";
    } catch (err) {
      return `invalid JSON: ${err.message}`;
    }
  },
});

// ---------------------------------------------------------------------------
// 2. AI Agent & Machine-Readable Endpoints ("Hidden Files" — Codex slice)
// ---------------------------------------------------------------------------
const sourceProjects = loadProjectsFromSource();
const sourceExperience = loadExperienceFromSource();
const sourceCapabilities = loadCapabilitiesFromSkillMap();

checkRegularFile("codex", "llms.txt", {
  validate: (txt) => {
    if (!/^#\s+Sanket Muchhala/m.test(txt)) return "missing `# Sanket Muchhala` H1 header";
    const requiredRefs = [
      "/llms-full.txt",
      "/profile.json",
      "/projects.md",
      "/resume.md",
      "/feed.xml",
    ];
    const missing = requiredRefs.filter((r) => !txt.includes(r));
    return missing.length ? `missing links: ${missing.join(", ")}` : "";
  },
});

checkRegularFile("codex", "llms-full.txt", {
  validate: (txt) => {
    if (txt.length < 1500) return `too short (${txt.length} chars) for full portfolio dossier`;
    if (!txt.includes(EXPECTED_EMAIL)) return `missing contact email ${EXPECTED_EMAIL}`;
    if (!txt.includes("Progressive Insurance")) return "missing work experience context";
    return "";
  },
});

checkRegularFile("codex", "profile.json", {
  validate: (txt) => {
    try {
      const p = JSON.parse(txt);
      const missing = ["basics", "work", "education", "projects"].filter((k) => !(k in p));
      if (missing.length) return `missing keys: ${missing.join(", ")}`;
      if (p.basics?.email && p.basics.email !== EXPECTED_EMAIL) {
        return `unexpected basics.email: ${p.basics.email}`;
      }
      return "";
    } catch (err) {
      return `invalid JSON: ${err.message}`;
    }
  },
});

checkRegularFile("codex", "projects.md", {
  validate: (txt) => {
    const missing = sourceProjects
      .slice(0, 10)
      .filter((p) => !txt.includes(p.name))
      .map((p) => p.name);
    return missing.length ? `missing project names: ${missing.join(", ")}` : "";
  },
});

checkRegularFile("codex", "resume.md", {
  validate: (txt) => {
    const missing = sourceExperience
      .filter((e) => !txt.includes(e.org))
      .map((e) => e.org);
    return missing.length ? `missing experience orgs: ${missing.join(", ")}` : "";
  },
});

checkRegularFile("codex", "feed.xml", {
  validate: (txt) => {
    if (!txt.includes("<rss") || !txt.includes("<channel>") || !txt.includes("<item>")) {
      return "invalid RSS 2.0 structure (missing <rss>, <channel>, or <item>)";
    }
    if (!txt.includes("atom:link")) return "missing <atom:link rel=\"self\">";
    return "";
  },
});

checkRegularFile("codex", ".well-known/agent-card.json", {
  validate: (txt) => {
    try {
      const card = JSON.parse(txt);
      const missing = ["name", "url", "documentationUrl"].filter((k) => !card[k]);
      if (missing.length) return `missing fields: ${missing.join(", ")}`;
      if (!JSON.stringify(card).includes("/llms.txt")) {
        return "agent-card does not reference /llms.txt";
      }
      return "";
    } catch (err) {
      return `invalid JSON: ${err.message}`;
    }
  },
});

checkRegularFile("codex", ".well-known/security.txt", {
  validate: (txt) => {
    const required = ["Contact:", "Expires:", "Canonical:"];
    const missing = required.filter((k) => !txt.includes(k));
    if (missing.length) return `missing RFC 9116 fields: ${missing.join(", ")}`;
    if (!txt.includes(EXPECTED_EMAIL)) return `missing ${EXPECTED_EMAIL} in Contact`;
    return "";
  },
});

checkRegularFile("codex", "humans.txt", {
  validate: (txt) => (txt.includes("Sanket Muchhala") ? "" : "missing author name"),
});

// ---------------------------------------------------------------------------
// 3. Walk all HTML pages in out/ and validate metadata, JSON-LD, links
// ---------------------------------------------------------------------------
const allFiles = walkFiles(OUT_DIR);
const htmlFiles = allFiles
  .map((f) => path.relative(OUT_DIR, f))
  .filter((rel) => rel.endsWith(".html") && !isNextInternalErrorPage(rel))
  .sort();

const indexablePages = new Map(); // routePath -> { rel, html, title, jsonLdNodes, h1s }
const noindexPages = new Map();
const titlesSeen = new Map();
const brokenInternalLinks = [];
const jsonLdSyntaxErrors = [];
const unescapedJsonLdPages = [];
const missingMetaIssues = [];
const canonicalIssues = [];
const ogImageIssues = [];
const twitterCardIssues = [];
const missingH1Pages = [];
const insecureHttpLinks = [];

for (const rel of htmlFiles) {
  const full = path.join(OUT_DIR, rel);
  const html = readTextSafe(full) ?? "";
  const routePath = routePathFromHtmlFile(rel);
  const metas = getMetaTags(html);
  const links = getLinkTags(html);

  const robotsValues = metas
    .filter((m) => (m.name || "").toLowerCase() === "robots")
    .map((m) => (m.content || "").toLowerCase());
  const isNoindex = robotsValues.some((v) => v.includes("noindex"));

  // Validate ALL JSON-LD blocks on every HTML page (core invariant)
  const jsonLdBlocks = getJsonLdBlocks(html);
  const parsedNodes = [];
  for (let i = 0; i < jsonLdBlocks.length; i++) {
    const raw = jsonLdBlocks[i];
    if (raw.includes("<")) {
      unescapedJsonLdPages.push(`${routePath}#block-${i}`);
    }
    try {
      const parsed = JSON.parse(raw);
      const ctx = parsed["@context"];
      if (!ctx || !String(ctx).includes("schema.org")) {
        jsonLdSyntaxErrors.push(`${routePath}#block-${i}: missing @context schema.org`);
      }
      const nodes = collectJsonLdNodes(parsed);
      if (nodes.length === 0) {
        jsonLdSyntaxErrors.push(`${routePath}#block-${i}: empty JSON-LD object`);
      }
      for (const node of nodes) {
        if (!node["@type"]) {
          jsonLdSyntaxErrors.push(`${routePath}#block-${i}: node missing @type`);
        }
      }
      parsedNodes.push(...nodes);
    } catch (err) {
      jsonLdSyntaxErrors.push(`${routePath}#block-${i}: ${err.message}`);
    }
  }

  // Check internal links on every HTML page
  const hrefs = getAnchorHrefs(html);
  for (const href of hrefs) {
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      continue;
    }
    if (/^http:\/\/(coursera\.org|sanketmuchhala\.com)/i.test(href)) {
      insecureHttpLinks.push(`${routePath} -> ${href}`);
    }
    let internalPath = null;
    if (href.startsWith("/") && !href.startsWith("//")) {
      internalPath = href;
    } else if (href.startsWith(SITE_URL + "/")) {
      const sub = href.slice(SITE_URL.length);
      const isExternalRepo = EXTERNAL_SAME_ORIGIN_PREFIXES.some((p) => sub.startsWith(p));
      if (!isExternalRepo) internalPath = sub;
    }
    if (internalPath) {
      const clean = internalPath.split("#")[0].split("?")[0];
      if (!resolveOutTarget(clean)) {
        // Ignore links to not-yet-merged codex hidden files during --baseline check
        const isCodexHidden = [
          "/llms.txt",
          "/llms-full.txt",
          "/profile.json",
          "/projects.md",
          "/resume.md",
          "/feed.xml",
          "/.well-known/agent-card.json",
          "/.well-known/security.txt",
          "/humans.txt",
        ].includes(clean);
        if (!isCodexHidden) {
          brokenInternalLinks.push(`${routePath} -> ${href}`);
        }
      }
    }
  }

  if (isNoindex) {
    noindexPages.set(routePath, { rel, html, jsonLdNodes: parsedNodes });
    continue;
  }

  const title = getTitle(html);
  const desc = metas.find((m) => (m.name || "").toLowerCase() === "description")?.content?.trim() || "";
  const canonical =
    links.find((l) => (l.rel || "").toLowerCase().split(/\s+/).includes("canonical"))?.href?.trim() ||
    "";
  const ogImage =
    metas.find((m) => (m.property || "").toLowerCase() === "og:image")?.content?.trim() || "";
  const twitterCard =
    metas.find((m) => (m.name || "").toLowerCase() === "twitter:card")?.content?.trim() || "";
  const h1s = getH1Texts(html);

  indexablePages.set(routePath, { rel, html, title, jsonLdNodes: parsedNodes, h1s });

  if (!title) missingMetaIssues.push(`${routePath}: missing <title>`);
  else {
    const prev = titlesSeen.get(title);
    if (prev) missingMetaIssues.push(`duplicate <title> "${title}" on ${prev} and ${routePath}`);
    else titlesSeen.set(title, routePath);
  }

  if (!desc) missingMetaIssues.push(`${routePath}: missing meta description`);

  const expectedCanonical = `${SITE_URL}${routePath}`;
  if (canonical !== expectedCanonical) {
    canonicalIssues.push(`${routePath}: expected ${expectedCanonical}, got ${canonical || "(none)"}`);
  }

  if (!ogImage) {
    ogImageIssues.push(`${routePath}: missing og:image`);
  } else {
    let imgPath = ogImage;
    if (imgPath.startsWith(SITE_URL)) imgPath = imgPath.slice(SITE_URL.length);
    if (!imgPath.startsWith("/") || !resolveOutTarget(imgPath)) {
      ogImageIssues.push(`${routePath}: og:image does not resolve in out/: ${ogImage}`);
    }
  }

  if (!twitterCard) {
    twitterCardIssues.push(`${routePath}: missing twitter:card`);
  }

  if (h1s.length === 0) {
    missingH1Pages.push(routePath);
  }
}

record(
  "core",
  "html:metadata-title-description",
  missingMetaIssues.length === 0,
  missingMetaIssues.length ? missingMetaIssues.join("; ") : `${indexablePages.size} indexable pages OK`,
);
record(
  "core",
  "html:canonical-self-referencing",
  canonicalIssues.length === 0,
  canonicalIssues.length ? canonicalIssues.join("; ") : `${indexablePages.size} canonicals match`,
);
record(
  "core",
  "html:og-image-resolves",
  ogImageIssues.length === 0,
  ogImageIssues.length ? ogImageIssues.join("; ") : "all og:image targets exist in out/",
);
record(
  "core",
  "html:twitter-card",
  twitterCardIssues.length === 0,
  twitterCardIssues.length ? twitterCardIssues.join("; ") : "all indexable pages set twitter:card",
);
record(
  "core",
  "jsonld:valid-syntax",
  jsonLdSyntaxErrors.length === 0 && unescapedJsonLdPages.length === 0,
  [...jsonLdSyntaxErrors, ...unescapedJsonLdPages.map((p) => `unescaped '<' in ${p}`)].join("; ") ||
    "all JSON-LD blocks valid & escaped",
);
record(
  "core",
  "links:internal-integrity",
  brokenInternalLinks.length === 0,
  brokenInternalLinks.length
    ? `${brokenInternalLinks.length} broken: ${brokenInternalLinks.slice(0, 8).join("; ")}`
    : "0 broken internal links",
);

// Non-homepage pages must always have an <h1> (core); homepage <h1> is Claude's slice
const nonHomeMissingH1 = missingH1Pages.filter((p) => p !== "/");
record(
  "core",
  "html:h1-non-home-pages",
  nonHomeMissingH1.length === 0,
  nonHomeMissingH1.length ? `missing <h1> on: ${nonHomeMissingH1.join(", ")}` : "all non-home pages have <h1>",
);
record(
  "claude",
  "html:h1-homepage",
  !missingH1Pages.includes("/"),
  missingH1Pages.includes("/") ? "missing <h1> on /" : `<h1> "${indexablePages.get("/")?.h1s[0]}"`,
);

// ---------------------------------------------------------------------------
// 4. Sitemap URL validation
// ---------------------------------------------------------------------------
const sitemapLocs = sitemapXml
  ? [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  : [];

const sitemapBroken = [];
const sitemapNonHtml = [];
const sitemapNoindex = [];
for (const loc of sitemapLocs) {
  if (!loc.startsWith(SITE_URL)) {
    sitemapBroken.push(`off-origin URL: ${loc}`);
    continue;
  }
  const routePath = loc.slice(SITE_URL.length) || "/";
  if (/\.(txt|json|md|xml|webmanifest)$/i.test(routePath)) {
    sitemapNonHtml.push(routePath);
  }
  if (noindexPages.has(routePath)) {
    sitemapNoindex.push(routePath);
  }
  if (!indexablePages.has(routePath)) {
    sitemapBroken.push(`does not map to an indexable HTML page: ${routePath}`);
  }
}

record(
  "core",
  "sitemap:valid-html-targets",
  sitemapLocs.length > 0 &&
    sitemapBroken.length === 0 &&
    sitemapNonHtml.length === 0 &&
    sitemapNoindex.length === 0,
  [...sitemapBroken, ...sitemapNonHtml.map((p) => `non-HTML ${p}`), ...sitemapNoindex.map((p) => `noindex ${p}`)].join(
    "; ",
  ) || `${sitemapLocs.length} sitemap URLs verified`,
);

const missingProjectsInSitemap = sourceProjects
  .filter((p) => !sitemapLocs.includes(`${SITE_URL}/projects/${p.id}/`))
  .map((p) => p.id);
record(
  "integration",
  "sitemap:canonical-project-pages",
  missingProjectsInSitemap.length === 0,
  missingProjectsInSitemap.length
    ? `${missingProjectsInSitemap.length}/${sourceProjects.length} project pages not in sitemap.xml`
    : `all ${sourceProjects.length} canonical project pages in sitemap.xml`,
);

// ---------------------------------------------------------------------------
// 5. Kimi slice — Technical SEO, Schema.org @graph, Robots AI crawlers, Resume parity
// ---------------------------------------------------------------------------
const aiCrawlers = [
  "OAI-SearchBot",
  "GPTBot",
  "Claude-SearchBot",
  "ClaudeBot",
  "PerplexityBot",
];
const missingCrawlers = aiCrawlers.filter(
  (bot) => !robotsTxt || !new RegExp(`User-Agent:\\s*${bot}\\b`, "i").test(robotsTxt),
);
record(
  "kimi",
  "robots:ai-crawler-rules",
  missingCrawlers.length === 0,
  missingCrawlers.length
    ? `missing explicit crawler rules: ${missingCrawlers.join(", ")}`
    : `${aiCrawlers.length} AI crawlers explicitly allowed`,
);

const homePage = indexablePages.get("/");
const homeLinks = homePage ? getLinkTags(homePage.html) : [];
const requiredHeadLinks = [
  { label: "feed.xml", match: (l) => (l.href || "").endsWith("/feed.xml") },
  { label: "llms.txt", match: (l) => (l.href || "").endsWith("/llms.txt") },
  { label: "profile.json", match: (l) => (l.href || "").endsWith("/profile.json") },
  { label: "humans.txt", match: (l) => (l.href || "").endsWith("/humans.txt") },
];
const missingHeadLinks = requiredHeadLinks
  .filter((req) => !homeLinks.some(req.match))
  .map((r) => r.label);
record(
  "kimi",
  "head:discovery-links",
  missingHeadLinks.length === 0,
  missingHeadLinks.length
    ? `missing <head> discovery <link> for: ${missingHeadLinks.join(", ")}`
    : "feed.xml, llms.txt, profile.json, humans.txt linked in <head>",
);

const homeNodes = homePage?.jsonLdNodes || [];
const personNode = homeNodes.find((n) => hasType(n, "Person"));
const websiteNode = homeNodes.find((n) => hasType(n, "WebSite"));
const profilePageNode = homeNodes.find((n) => hasType(n, "ProfilePage"));
const personMissingFields = personNode
  ? ["worksFor", "alumniOf", "knowsAbout", "hasCredential", "sameAs"].filter((k) => !personNode[k])
  : ["Person node missing"];
record(
  "kimi",
  "jsonld:root-graph-richness",
  Boolean(personNode && websiteNode && profilePageNode && personMissingFields.length === 0),
  [
    !websiteNode ? "missing WebSite" : "",
    !profilePageNode ? "missing ProfilePage" : "",
    personMissingFields.length ? `Person missing: ${personMissingFields.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("; ") || "Person + WebSite + ProfilePage with full attributes",
);

const kimiPageJsonLdChecks = [
  { path: "/building/", types: ["BreadcrumbList", "CollectionPage"] },
  { path: "/certifications/", types: ["BreadcrumbList", "CollectionPage"] },
  { path: "/writing/", types: ["BreadcrumbList", "CollectionPage"] },
  { path: "/spaces/", types: ["BreadcrumbList", "FAQPage"] },
  { path: "/terminal/", types: ["BreadcrumbList", "WebApplication"] },
];
const missingKimiSchemas = [];
for (const check of kimiPageJsonLdChecks) {
  const page = indexablePages.get(check.path);
  const nodes = page?.jsonLdNodes || [];
  for (const t of check.types) {
    if (!nodes.some((n) => hasType(n, t))) {
      missingKimiSchemas.push(`${check.path} missing ${t}`);
    }
  }
}
record(
  "kimi",
  "jsonld:standalone-pages",
  missingKimiSchemas.length === 0,
  missingKimiSchemas.length ? missingKimiSchemas.join("; ") : "all 5 standalone pages have expected schemas",
);

const resumePage = indexablePages.get("/resume/");
const resumeHasSchema = Boolean(
  resumePage?.jsonLdNodes.some((n) => hasType(n, "Person") || hasType(n, "ProfilePage")),
);
const resumeHasStaleEmail = Boolean(resumePage?.html.includes("sanketmuchhala@gmail.com"));
record(
  "kimi",
  "resume:seo-parity-and-email",
  Boolean(resumePage && resumeHasSchema && !resumeHasStaleEmail),
  [
    !resumePage ? "resume page missing" : "",
    !resumeHasSchema ? "missing Person/ProfilePage JSON-LD" : "",
    resumeHasStaleEmail ? "contains stale sanketmuchhala@gmail.com" : "",
  ]
    .filter(Boolean)
    .join("; ") || "resume JSON-LD & contact email verified",
);

const certsSource = readTextSafe(path.join(process.cwd(), "src/data/certifications.ts")) ?? "";
const hasHttpCert = /http:\/\//i.test(certsSource) || insecureHttpLinks.length > 0;
record(
  "kimi",
  "links:no-insecure-http-certifications",
  !hasHttpCert,
  hasHttpCert
    ? [
        /http:\/\//i.test(certsSource) ? "http:// found in src/data/certifications.ts" : "",
        ...insecureHttpLinks,
      ]
        .filter(Boolean)
        .join("; ")
    : "all certification & site links use https://",
);

// ---------------------------------------------------------------------------
// 6. Claude slice — Deep SEO Content Recovery & Crawlable SSR HTML
//    NOTE: Always check visible/semantic DOM text (stripTags — excluding <script>
//    RSC flight payloads!) and real <a> hrefs so non-JS crawlers actually see it.
// ---------------------------------------------------------------------------
const projectsPage = indexablePages.get("/projects/");
const projectsText = projectsPage ? stripTags(projectsPage.html) : "";
const projectsHrefs = new Set(
  projectsPage ? getAnchorHrefs(projectsPage.html).map((h) => h.split("#")[0].split("?")[0]) : [],
);
const missingProjectNamesOnIndex = sourceProjects
  .filter((p) => !projectsText.includes(p.name))
  .map((p) => p.name);
const missingProjectLinksOnIndex = sourceProjects
  .filter((p) => !projectsHrefs.has(`/projects/${p.id}/`))
  .map((p) => p.id);
record(
  "claude",
  "crawl:projects-index-ssr",
  missingProjectNamesOnIndex.length === 0 && missingProjectLinksOnIndex.length === 0,
  missingProjectNamesOnIndex.length || missingProjectLinksOnIndex.length
    ? `missing ${missingProjectNamesOnIndex.length} names & ${missingProjectLinksOnIndex.length} /projects/<id>/ <a> links in SSR DOM`
    : `all ${sourceProjects.length} projects & <a> links present in /projects/ SSR DOM`,
);

const missingCanonicalProjectPages = [];
const noindexCanonicalProjectPages = [];
let projectsWithRichWriteups = 0;
for (const p of sourceProjects) {
  const route = `/projects/${p.id}/`;
  if (noindexPages.has(route)) {
    noindexCanonicalProjectPages.push(p.id);
  } else if (!indexablePages.has(route)) {
    missingCanonicalProjectPages.push(p.id);
  } else {
    const words = stripTags(indexablePages.get(route).html).split(/\s+/).filter(Boolean).length;
    if (words >= 150) projectsWithRichWriteups++;
  }
}
record(
  "claude",
  "crawl:canonical-project-pages",
  missingCanonicalProjectPages.length === 0 &&
    noindexCanonicalProjectPages.length === 0 &&
    projectsWithRichWriteups >= 20,
  missingCanonicalProjectPages.length || noindexCanonicalProjectPages.length
    ? `missing ${missingCanonicalProjectPages.length} pages, ${noindexCanonicalProjectPages.length} marked noindex`
    : `${sourceProjects.length} indexable project pages (${projectsWithRichWriteups} with >=150 words)`,
);

const experiencePage = indexablePages.get("/experience/");
const experienceText = experiencePage ? stripTags(experiencePage.html) : "";
const missingExperienceStints = sourceExperience
  .filter(
    (e) =>
      !experienceText.includes(e.org) ||
      !experienceText.includes(e.title) ||
      (e.firstPoint && !experienceText.includes(e.firstPoint)),
  )
  .map((e) => `${e.org} (${e.title})`);
record(
  "claude",
  "crawl:experience-all-stints-ssr",
  missingExperienceStints.length === 0,
  missingExperienceStints.length
    ? `missing stint details in SSR DOM: ${missingExperienceStints.join("; ")}`
    : `all ${sourceExperience.length} timeline stints + bullets in /experience/ SSR DOM`,
);

const skillMapPage = indexablePages.get("/skill-map/");
const skillMapText = skillMapPage ? stripTags(skillMapPage.html) : "";
const capsWithDesc = sourceCapabilities.filter((c) => c.description);
const matchedCapDescs = capsWithDesc.filter((c) => skillMapText.includes(c.description));
record(
  "claude",
  "crawl:skill-map-capability-descriptions",
  capsWithDesc.length > 0 && matchedCapDescs.length === capsWithDesc.length,
  `${matchedCapDescs.length}/${capsWithDesc.length} capability descriptions in /skill-map/ SSR DOM`,
);

// ---------------------------------------------------------------------------
// 7. Integration slice — Cross-branch JSON-LD glue on /projects/ & /projects/<id>/
// ---------------------------------------------------------------------------
const projectsPageHasSchema = Boolean(
  projectsPage?.jsonLdNodes.some((n) => hasType(n, "BreadcrumbList")) &&
    projectsPage?.jsonLdNodes.some((n) => hasType(n, "CollectionPage") || hasType(n, "ItemList")),
);
record(
  "integration",
  "jsonld:projects-index",
  projectsPageHasSchema,
  projectsPageHasSchema
    ? "BreadcrumbList + CollectionPage/ItemList on /projects/"
    : "missing BreadcrumbList or CollectionPage/ItemList on /projects/",
);

const sampleProject = sourceProjects[0];
const sampleProjectPage = sampleProject
  ? indexablePages.get(`/projects/${sampleProject.id}/`)
  : null;
const projectDetailHasSchema = Boolean(
  sampleProjectPage?.jsonLdNodes.some((n) => hasType(n, "BreadcrumbList")) &&
    sampleProjectPage?.jsonLdNodes.some(
      (n) => hasType(n, "SoftwareSourceCode") || hasType(n, "SoftwareApplication"),
    ),
);
record(
  "integration",
  "jsonld:project-detail",
  projectDetailHasSchema,
  projectDetailHasSchema
    ? `BreadcrumbList + SoftwareSourceCode/Application on /projects/${sampleProject.id}/`
    : `missing BreadcrumbList or SoftwareSourceCode/Application on /projects/${sampleProject?.id ?? "<id>"}/`,
);

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const counts = {
  PASS: results.filter((r) => r.status === "PASS").length,
  WARN: results.filter((r) => r.status === "WARN").length,
  FAIL: results.filter((r) => r.status === "FAIL").length,
};

if (JSON_OUTPUT) {
  console.log(
    JSON.stringify(
      {
        mode: BASELINE_MODE ? "baseline" : "strict",
        outDir: OUT_DIR,
        htmlPages: { indexable: indexablePages.size, noindex: noindexPages.size },
        counts,
        results,
      },
      null,
      2,
    ),
  );
} else {
  console.log(
    `\nSEO / GEO / Agent-Visibility Verification (${BASELINE_MODE ? "BASELINE" : "STRICT"} mode)`,
  );
  console.log(
    `Target: ${OUT_DIR} (${indexablePages.size} indexable HTML, ${noindexPages.size} noindex redirects)\n`,
  );
  for (const r of results) {
    const tag = r.status.padEnd(4);
    const slice = `[${r.slice}]`.padEnd(13);
    console.log(`  ${tag}  ${slice}  ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
  }
  console.log(
    `\nSummary: ${counts.PASS} passed, ${counts.WARN} warnings, ${counts.FAIL} failed.\n`,
  );
}

process.exit(counts.FAIL > 0 ? 1 : 0);
