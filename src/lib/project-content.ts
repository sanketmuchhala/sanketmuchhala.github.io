import { readFile } from "node:fs/promises";
import path from "node:path";
import { legacyProjectIds } from "@/data/legacy-routes";

/**
 * Long-form project write-ups, read from _projects/*.md at build time and
 * rendered to plain semantic HTML.
 *
 * The converter covers the Markdown these files actually use: headings,
 * paragraphs, nested bullet and numbered lists, fenced code, bold, italic,
 * inline code, and links. Everything is escaped first; raw HTML blocks
 * (the old site's slideshows, scripts, and styles) are dropped, and links
 * keep only http(s), mailto, and site-relative targets.
 */

export type ProjectWriteUp = {
  /** Rendered HTML, safe to inject. */
  html: string;
  /** Plain-text word count of the write-up. */
  words: number;
};

const PROJECTS_DIR = path.join(process.cwd(), "_projects");

/** Project id → legacy slug, which is also the write-up's filename. */
const fileFor = new Map<string, string>();
for (const [slug, id] of Object.entries(legacyProjectIds)) {
  // Two slugs point at PreFlight; the file is 25-preflight.md.
  if (!fileFor.has(id) || slug === "25-preflight") fileFor.set(id, slug);
}

export async function getProjectWriteUp(id: string, title: string): Promise<ProjectWriteUp | null> {
  const slug = fileFor.get(id);
  if (!slug) return null;
  let source: string;
  try {
    source = await readFile(path.join(PROJECTS_DIR, `${slug}.md`), "utf8");
  } catch {
    return null;
  }
  const html = markdownToHtml(stripFrontmatter(source), title);
  const text = html.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return words ? { html, words } : null;
}

/* ---------- Markdown ---------- */

function stripFrontmatter(source: string) {
  return source.replace(/^﻿?---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function safeHref(raw: string) {
  const href = raw.trim();
  if (/^(https?:|mailto:)/i.test(href) || /^\/(?!\/)/.test(href) || href.startsWith("#")) return href;
  return null;
}

/** Inline Markdown on one escaped line of text. */
function inline(text: string) {
  const codes: string[] = [];
  // Code spans first, so nothing inside them is formatted.
  let out = escapeHtml(text).replace(/`([^`]+)`/g, (_, code: string) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out
    // Images belonged to the old slideshows; keep only their alt text out of the page.
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, label: string, href: string) => {
      const safe = safeHref(href.replace(/&amp;/g, "&"));
      if (!safe) return label;
      const external = /^https?:/i.test(safe);
      return `<a href="${escapeHtml(safe)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, "$1<em>$2</em>");
  return out.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]);
}

type ListItem = { indent: number; ordered: boolean; text: string };

/** Nested lists from consecutive list lines, by indentation. */
function renderList(items: ListItem[]): string {
  let html = "";
  const stack: { indent: number; tag: "ul" | "ol" }[] = [];
  for (const item of items) {
    const tag = item.ordered ? "ol" : "ul";
    while (stack.length && item.indent < stack[stack.length - 1].indent) {
      html += `</li></${stack.pop()!.tag}>`;
    }
    const top = stack[stack.length - 1];
    if (!top || item.indent > top.indent) {
      stack.push({ indent: item.indent, tag });
      html += `<${tag}><li>`;
    } else {
      html += "</li><li>";
    }
    html += inline(item.text);
  }
  while (stack.length) html += `</li></${stack.pop()!.tag}>`;
  return html;
}

export function markdownToHtml(markdown: string, title = ""): string {
  const source = markdown
    .replace(/\r\n?/g, "\n")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const lines = source.split("\n");
  const blocks: string[] = [];
  const titleKey = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  let paragraph: string[] = [];
  let list: ListItem[] = [];

  const flushParagraph = () => {
    if (paragraph.length) blocks.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) blocks.push(renderList(list));
    list = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Raw HTML block, up to the next blank line. Slideshows are dropped;
    // the old tech-tag chips become a plain list, keeping their keywords.
    if (/^<[a-zA-Z!/]/.test(trimmed)) {
      flushParagraph();
      flushList();
      const block = [line];
      while (i + 1 < lines.length && lines[i + 1].trim() !== "") block.push(lines[++i]);
      const tags = [...block.join("\n").matchAll(/<span class="tech-tag">([^<]+)<\/span>/g)].map((m) => m[1].trim().replace(/&amp;/g, "&"));
      if (tags.length) blocks.push(`<ul>${tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`);
      continue;
    }

    const fence = trimmed.match(/^(```|~~~)/);
    if (fence) {
      flushParagraph();
      flushList();
      const code: string[] = [];
      while (i + 1 < lines.length && !lines[i + 1].trim().startsWith(fence[1])) code.push(lines[++i]);
      i++; // closing fence
      blocks.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      // A blank line inside a list keeps the list going if more items follow.
      const next = lines.slice(i + 1).find((l) => l.trim());
      if (!next || !/^\s*([-*+]|\d+\.)\s+/.test(next)) flushList();
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.*?)\s*#*$/);
    if (heading) {
      flushParagraph();
      flushList();
      // The page already has the project name as its <h1>.
      if (heading[1].length === 1 && heading[2].toLowerCase().replace(/[^a-z0-9]/g, "") === titleKey) continue;
      const level = Math.min(4, Math.max(2, heading[1].length));
      blocks.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph();
      flushList();
      continue;
    }

    const item = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    if (item) {
      flushParagraph();
      list.push({ indent: item[1].replace(/\t/g, "  ").length, ordered: /\d/.test(item[2]), text: item[3] });
      continue;
    }

    // A wrapped line continues the current list item.
    if (list.length && /^\s+/.test(line)) {
      list[list.length - 1].text += ` ${trimmed}`;
      continue;
    }
    flushList();
    paragraph.push(trimmed);
  }
  flushParagraph();
  flushList();
  return blocks.join("\n");
}
