#!/usr/bin/env node
/**
 * Refresh src/data/site-metrics.ts: load each live site's home page in a
 * headless Chromium and record what it weighs, how fast it paints, what it
 * looks like (colors by screen area, fonts by text), and what it runs on.
 * Domain age comes from public RDAP. Numbers are from one cold load on this
 * machine's network, so treat them as a snapshot, not a benchmark.
 *
 *   node scripts/measure_sites.mjs
 *
 * Needs a Chromium: set CHROME_PATH, or have Playwright's headless shell in
 * ~/Library/Caches/ms-playwright.
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SITES = {
  "language-lineage": "https://www.languagelineage.org",
  "funny-news": "https://www.funnynews.club",
  raichu: "https://raichu.live",
  kemlang: "https://www.kemlang.cloud",
  "one-router": "https://one-router.dev",
  jobsboard: "https://jobsboard.dev",
};
const PORT = 9347;
const SETTLE_MS = 4000;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "site-metrics.ts");

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = join(homedir(), "Library", "Caches", "ms-playwright");
  for (const dir of readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell")).sort().reverse()) {
    for (const sub of readdirSync(join(cache, dir))) {
      const bin = join(cache, dir, sub, "chrome-headless-shell");
      if (existsSync(bin)) return bin;
    }
  }
  throw new Error("No Chromium found; set CHROME_PATH");
}

/** A tiny DevTools-protocol client over the built-in WebSocket. */
async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method) listeners.forEach((l) => l(m));
  };
  return {
    send: (method, params = {}, sessionId) =>
      new Promise((r) => {
        const i = ++id;
        pending.set(i, r);
        ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
      }),
    on: (fn) => listeners.push(fn),
    close: () => ws.close(),
  };
}

/** Runs inside each page once it has settled. */
const IN_PAGE = `(() => {
  const nav = performance.getEntriesByType("navigation")[0] || {};
  const fcp = performance.getEntriesByName("first-contentful-paint")[0];
  const lcpEntries = window.__lcp || [];
  const lcp = lcpEntries.length ? lcpEntries[lcpEntries.length - 1].startTime : null;

  // Colors by how much of the first screen they cover.
  const vw = innerWidth, vh = innerHeight;
  const area = new Map();
  const add = (c, a) => {
    const m = c.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return;
    const [r, g, b, alpha = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (alpha < 0.5 || a <= 0) return;
    const q = (v) => Math.min(255, Math.round(v / 24) * 24);
    const hex = "#" + [q(r), q(g), q(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
    area.set(hex, (area.get(hex) || 0) + a);
  };
  add(getComputedStyle(document.documentElement).backgroundColor, vw * vh * 0.2);
  add(getComputedStyle(document.body).backgroundColor, vw * vh);
  const fonts = new Map();
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (!w || !h) continue;
    const st = getComputedStyle(el);
    if (st.visibility === "hidden" || st.opacity === "0") continue;
    add(st.backgroundColor, w * h);
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
    if (own) {
      const size = parseFloat(st.fontSize) || 16;
      add(st.color, own.length * size * size * 0.6);
      // next/font names look like "__DM_Sans_e64f39": keep "DM Sans".
      const family = st.fontFamily.split(",")[0].replace(/["']/g, "").trim()
        .replace(/^__/, "").replace(/_[0-9a-f]{6}$/, "").replace(/_/g, " ");
      fonts.set(family, (fonts.get(family) || 0) + own.length * size);
    }
  }
  const palette = [...area.entries()].sort((a, b) => b[1] - a[1]);
  const total = palette.reduce((s, [, a]) => s + a, 0) || 1;

  const framework =
    window.__NEXT_DATA__ || document.querySelector("script[src*='/_next/']") ? "Next.js" :
    window.__NUXT__ ? "Nuxt" :
    document.querySelector("[data-astro-cid], astro-island") ? "Astro" :
    document.querySelector("script[type=module][src*='/assets/']") ? "Vite" :
    document.querySelector("[data-reactroot], #root") ? "React" : "Static";

  return {
    ttfb: nav.responseStart ? Math.round(nav.responseStart) : null,
    fcp: fcp ? Math.round(fcp.startTime) : null,
    lcp: lcp ? Math.round(lcp) : null,
    load: nav.loadEventEnd ? Math.round(nav.loadEventEnd) : null,
    domNodes: document.getElementsByTagName("*").length,
    palette: palette.slice(0, 6).map(([hex, a]) => [hex, Math.round((a / total) * 1000) / 10]),
    fonts: [...fonts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f]) => f),
    framework,
    title: document.title,
  };
})()`;

const KIND = (type, mime) => {
  if (type === "Document") return "html";
  if (type === "Script" || /javascript/.test(mime)) return "js";
  if (type === "Stylesheet" || /css/.test(mime)) return "css";
  if (type === "Image" || /^image\//.test(mime)) return "images";
  if (type === "Font" || /font/.test(mime)) return "fonts";
  return "other";
};

function hostOf(headers) {
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]));
  if (h["x-vercel-id"] || /vercel/i.test(h.server ?? "")) return "Vercel";
  if (h["x-github-request-id"] || /github/i.test(h.server ?? "")) return "GitHub Pages";
  if (h["x-nf-request-id"] || /netlify/i.test(h.server ?? "")) return "Netlify";
  if (/railway/i.test(h.server ?? "") || h["x-railway-request-id"]) return "Railway";
  if (h["cf-ray"] || /cloudflare/i.test(h.server ?? "")) return "Cloudflare";
  return h.server || "Unknown";
}

async function domainAge(url) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  try {
    const res = await fetch(`https://rdap.org/domain/${host}`, {
      headers: { accept: "application/rdap+json", "user-agent": "Mozilla/5.0 (compatible; site-metrics/1.0)" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const reg = (data.events ?? []).find((e) => e.eventAction === "registration");
    return reg ? reg.eventDate.slice(0, 10) : null;
  } catch {
    return null;
  }
}

async function measure(cdp, id, url) {
  const { result } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { result: att } = await cdp.send("Target.attachToTarget", { targetId: result.targetId, flatten: true });
  const sid = att.sessionId;
  const reqs = new Map();
  let docHeaders = {};
  cdp.on((m) => {
    if (m.sessionId !== sid) return;
    if (m.method === "Network.responseReceived") {
      const { requestId, type, response } = m.params;
      reqs.set(requestId, { kind: KIND(type, response.mimeType ?? ""), bytes: 0 });
      if (type === "Document" && !Object.keys(docHeaders).length) docHeaders = response.headers;
    }
    if (m.method === "Network.loadingFinished") {
      const r = reqs.get(m.params.requestId);
      if (r) r.bytes = m.params.encodedDataLength;
    }
  });
  for (const d of ["Network.enable", "Page.enable", "Runtime.enable"]) await cdp.send(d, {}, sid);
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true }, sid);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sid);
  await cdp.send(
    "Page.addScriptToEvaluateOnNewDocument",
    { source: "window.__lcp=[];new PerformanceObserver(l=>window.__lcp.push(...l.getEntries())).observe({type:'largest-contentful-paint',buffered:true});" },
    sid,
  );
  await cdp.send("Page.navigate", { url }, sid);
  await new Promise((r) => setTimeout(r, SETTLE_MS + 4000));
  const { result: ev } = await cdp.send("Runtime.evaluate", { expression: IN_PAGE, returnByValue: true }, sid);
  await cdp.send("Target.closeTarget", { targetId: result.targetId });

  const weight = { html: 0, js: 0, css: 0, images: 0, fonts: 0, other: 0 };
  for (const r of reqs.values()) weight[r.kind] += r.bytes;
  for (const k of Object.keys(weight)) weight[k] = Math.round(weight[k] / 1024);
  const page = ev.result.value;
  return {
    url,
    host: hostOf(docHeaders),
    framework: page.framework,
    requests: reqs.size,
    weightKb: weight,
    ttfb: page.ttfb,
    fcp: page.fcp,
    lcp: page.lcp,
    load: page.load,
    domNodes: page.domNodes,
    palette: page.palette,
    fonts: page.fonts,
    registered: await domainAge(url),
  };
}

const chrome = spawn(
  findChrome(),
  [`--remote-debugging-port=${PORT}`, "--hide-scrollbars", `--user-data-dir=${mkdtempSync(join(tmpdir(), "measure-"))}`, "about:blank"],
  { stdio: "ignore" },
);
try {
  let version;
  for (let i = 0; i < 40 && !version; i++) {
    await new Promise((r) => setTimeout(r, 250));
    version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()).catch(() => null);
  }
  const cdp = await connect(version.webSocketDebuggerUrl);
  const metrics = {};
  for (const [id, url] of Object.entries(SITES)) {
    metrics[id] = await measure(cdp, id, url);
    const m = metrics[id];
    const kb = Object.values(m.weightKb).reduce((s, v) => s + v, 0);
    console.log(`${id}: ${kb} KB, ${m.requests} req, LCP ${m.lcp}ms, ${m.host}/${m.framework}, ${m.fonts.join(" + ")}, reg ${m.registered}`);
  }
  cdp.close();
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(
    OUT,
    `// Generated by scripts/measure_sites.mjs. Do not edit by hand.

/** One cold load of each site's home page (1280x800, cache off), ${today}. */
export type SiteMetrics = {
  url: string;
  /** Where it is served from, read from response headers. */
  host: string;
  framework: string;
  requests: number;
  /** Transferred KB by kind of file. */
  weightKb: { html: number; js: number; css: number; images: number; fonts: number; other: number };
  /** Milliseconds from navigation start. */
  ttfb: number | null;
  fcp: number | null;
  lcp: number | null;
  load: number | null;
  domNodes: number;
  /** Main colors of the first screen, with their share of it in percent. */
  palette: [string, number][];
  /** Font families by amount of text. */
  fonts: string[];
  /** Domain registration date from RDAP. */
  registered: string | null;
};

export const siteMetricsMeasuredOn = "${today}";

export const siteMetrics: Record<string, SiteMetrics> = ${JSON.stringify(metrics, null, 2)};
`,
  );
  console.log(`wrote ${OUT}`);
} finally {
  chrome.kill();
}
