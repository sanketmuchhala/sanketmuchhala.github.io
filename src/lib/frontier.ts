import type {
  Country,
  FrontierModel,
  FrontierPayload,
  FrontierSummary,
  InferenceModel,
  Lab,
} from "@/data/frontier-labs";
import fallbackData from "@/data/frontier-fallback.json";
import { get } from "node:https";

/**
 * Frontier AI training runs since 2020, for the homepage hero.
 *
 * Feed A: Epoch AI's notable models CSV (compute and cost).
 * Feed B: OpenRouter's public model catalog, for launches Epoch has not
 * logged yet. Both are read at build time; the scheduled deploy rebuilds
 * the site so new releases show up on their own.
 */

const EPOCH_CSV = "https://epoch.ai/data/notable_ai_models.csv";
const OPENROUTER_MODELS = "https://openrouter.ai/api/v1/models";
const SINCE = "2020-01-01";
const LIVE_WINDOW_DAYS = 90;

/**
 * GET a URL as text with Node's https client. This runs only at build time,
 * and it stays out of Next's fetch cache, which refuses bodies over 2MB
 * (the Epoch CSV is larger) and treats uncached fetches as dynamic.
 */
function fetchText(url: string, redirects = 3): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = get(url, { headers: { "user-agent": "Mozilla/5.0", accept: "*/*" }, timeout: 20_000 }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location && redirects > 0) {
        res.resume();
        resolve(fetchText(new URL(res.headers.location, url).toString(), redirects - 1));
        return;
      }
      if (status !== 200) {
        res.resume();
        reject(new Error(`${new URL(url).host} ${status}`));
        return;
      }
      res.setEncoding("utf8");
      let body = "";
      res.on("data", (chunk: string) => (body += chunk));
      res.on("end", () => resolve(body));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error(`${new URL(url).host} timed out`)));
    req.on("error", reject);
  });
}

/* ---------- CSV ---------- */

/** RFC 4180 CSV: quoted fields may hold commas, doubled quotes, and newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/* ---------- Labs ---------- */

const LAB_ORGS: [Lab, RegExp][] = [
  ["openai", /^openai$/i],
  ["anthropic", /^anthropic$/i],
  ["google", /^(google|google deepmind|deepmind|google research|google brain)$/i],
  ["deepseek", /^deepseek$/i],
  ["qwen", /^(alibaba|qwen)/i],
  ["kimi", /^(moonshot|moonshot ai|kimi)$/i],
];

/** Industry labs kept in the "other" bucket; academic models are left out. */
const OTHER_LABS =
  /^(meta|meta ai|facebook|xai|mistral|z\.ai|zhipu|01\.ai|minimax|bytedance|microsoft|nvidia|amazon|baidu|tencent|xiaomi|inflection|ai21|cohere|apple|stepfun|baichuan|thinking machines)/i;

function labOf(orgs: string[]): Lab | null {
  for (const [lab, re] of LAB_ORGS) if (orgs.some((o) => re.test(o))) return lab;
  return orgs.some((o) => OTHER_LABS.test(o)) ? "other" : null;
}

function countryOf(raw: string): Country | null {
  if (/United States/i.test(raw)) return "US";
  if (/China/i.test(raw)) return "CN";
  return null;
}

const num = (raw: string | undefined) => {
  const v = Number(raw?.trim());
  return Number.isFinite(v) && v > 0 ? v : null;
};

/** "DeepSeek-V3 (Mar 2025)" → "deepseekv3", for matching across feeds. */
export const normalizeName = (name: string) =>
  name
    .replace(/^[^:]+:\s*/, "")
    .replace(/\(.*?\)/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------- Feed A: Epoch AI ---------- */

type EpochRow = Omit<FrontierModel, "plotCostUsd" | "plotBasis">;

async function fetchEpoch(): Promise<EpochRow[]> {
  const [header, ...rows] = parseCsv(await fetchText(EPOCH_CSV));
  const col = (name: string) => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`Epoch CSV is missing "${name}"`);
    return i;
  };
  const c = {
    model: col("Model"),
    org: col("Organization"),
    date: col("Publication date"),
    flop: col("Training compute (FLOP)"),
    cost: col("Training compute cost (2023 USD)"),
    params: col("Parameters"),
    country: col("Country (of organization)"),
    frontier: col("Frontier model"),
  };

  // Revisions such as "DeepSeek-V3 (Mar 2025)" fold into their first release.
  const byName = new Map<string, EpochRow>();
  for (const r of rows) {
    const date = r[c.date]?.trim();
    if (!date || date < SINCE) continue;
    const flop = num(r[c.flop]);
    const cost = num(r[c.cost]);
    if (!flop && !cost) continue;
    const orgs = r[c.org].split(",").map((o) => o.trim());
    const country = countryOf(r[c.country]);
    let lab = labOf(orgs);
    if (!lab && r[c.frontier]?.trim() === "True") lab = "other";
    if (!lab || !country) continue;

    const name = r[c.model].trim();
    const key = normalizeName(name);
    const prev = byName.get(key);
    if (prev && prev.releaseDate <= date) continue;
    byName.set(key, {
      id: `epoch-${slug(name)}`,
      name: name.replace(/\s*\(.*?\)\s*$/, ""),
      lab,
      orgDisplay: orgs[0],
      releaseDate: date.slice(0, 10),
      country,
      flop,
      trainingCostUsd: cost,
      parameters: num(r[c.params]),
      source: "epoch",
    });
  }
  return [...byName.values()];
}

/* ---------- Feed B: OpenRouter launches ---------- */

const LIVE_PREFIXES: [string, Lab, Country][] = [
  ["openai/", "openai", "US"],
  ["anthropic/", "anthropic", "US"],
  ["google/", "google", "US"],
  ["deepseek/", "deepseek", "CN"],
  ["qwen/", "qwen", "CN"],
  ["moonshotai/", "kimi", "CN"],
  ["z-ai/", "other", "CN"],
  ["thudm/", "other", "CN"],
  ["minimax/", "other", "CN"],
  ["meta-llama/", "other", "US"],
  ["x-ai/", "other", "US"],
];

/** Small, image, audio, safety, and domain-tuned models are not frontier runs. */
const NOT_FRONTIER =
  /\b(mini|nano|lite|flash\w*|small|tiny|micro|haiku|image|banana|vision|audio|tts|embed\w*|guard|moderation|search|legal|cyber|medical|coder)\b|\b\d{1,2}b\b|\ba\d+b\b/i;
/** Budget tiers sit below this output price (USD per 1M tokens). */
const MIN_FRONTIER_OUTPUT_PRICE = 2;

type OpenRouterModel = {
  id: string;
  name: string;
  created: number;
  pricing?: { prompt?: string; completion?: string };
};

type CatalogEntry = InferenceModel & { key: string; orgDisplay: string; created: number };

const cents = (n: number) => Math.round(n * 100) / 100;

/** Flagship text models from the major US and Chinese labs, one row per base model. */
async function fetchCatalog(): Promise<CatalogEntry[]> {
  const { data } = JSON.parse(await fetchText(OPENROUTER_MODELS)) as { data: OpenRouterModel[] };
  const byKey = new Map<string, CatalogEntry>();
  for (const m of data) {
    if (m.id.includes(":")) continue; // :free, :batch, :tee variants
    const match = LIVE_PREFIXES.find(([p]) => m.id.startsWith(p));
    if (!match) continue;
    const name = m.name.replace(/^[^:]+:\s*/, "");
    if (NOT_FRONTIER.test(`${m.id} ${name}`)) continue;
    const prompt = cents(Number(m.pricing?.prompt ?? 0) * 1e6);
    const completion = cents(Number(m.pricing?.completion ?? 0) * 1e6);
    if (!(prompt > 0) || !(completion > 0)) continue;
    // "X Pro" is the same base model as "X"; keep the first one listed.
    const key = normalizeName(name.replace(/\s+pro$/i, ""));
    const prev = byKey.get(key);
    if (prev && prev.created <= m.created) continue;
    byKey.set(key, {
      key,
      id: `or-${slug(m.id)}`,
      name,
      lab: match[1],
      country: match[2],
      orgDisplay: m.id.split("/")[0],
      created: m.created,
      releaseDate: new Date(m.created * 1000).toISOString().slice(0, 10),
      pricePer1M: { prompt, completion },
      blendedPer1M: cents((3 * prompt + completion) / 4),
    });
  }
  return [...byKey.values()].sort((x, y) => x.created - y.created);
}

/** Recent flagship launches that Epoch has not logged yet. */
function liveLaunches(catalog: CatalogEntry[], known: Set<string>, now: number): EpochRow[] {
  return catalog
    .filter(
      (m) =>
        (now - m.created * 1000) / 86_400_000 <= LIVE_WINDOW_DAYS &&
        m.pricePer1M.completion >= MIN_FRONTIER_OUTPUT_PRICE &&
        !known.has(m.key),
    )
    .map((m) => ({
      id: m.id.replace(/^or-/, "live-"),
      name: m.name,
      lab: m.lab,
      orgDisplay: m.orgDisplay,
      releaseDate: m.releaseDate,
      country: m.country,
      flop: null,
      trainingCostUsd: null,
      parameters: null,
      pricePer1M: m.pricePer1M,
      source: "live_launch" as const,
    }));
}

const toInference = (m: CatalogEntry): InferenceModel => ({
  id: m.id,
  name: m.name,
  lab: m.lab,
  country: m.country,
  releaseDate: m.releaseDate,
  pricePer1M: m.pricePer1M,
  blendedPer1M: m.blendedPer1M,
});

/* ---------- Plot values and summary ---------- */

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : NaN;
};

/** Labs inside the "other" bucket, matched across Epoch org names and OpenRouter prefixes. */
function family(m: EpochRow) {
  if (m.lab !== "other") return m.lab;
  const org = m.orgDisplay.toLowerCase();
  if (/z\.ai|z-ai|zhipu|thudm/.test(org)) return "zhipu";
  if (/^x-?ai/.test(org)) return "xai";
  if (/meta|facebook/.test(org)) return "meta";
  if (/minimax/.test(org)) return "minimax";
  return org;
}

/**
 * Every model gets a cost to plot: the reported one; else FLOP times the
 * median dollars-per-FLOP of runs that report both (per year, since compute
 * gets cheaper); else, for a same-day launch, its lab's largest known run.
 */
function withPlotCost(rows: EpochRow[]): FrontierModel[] {
  const ratios = new Map<string, number[]>();
  for (const r of rows) {
    if (r.flop && r.trainingCostUsd) {
      const y = r.releaseDate.slice(0, 4);
      ratios.set(y, [...(ratios.get(y) ?? []), r.trainingCostUsd / r.flop]);
    }
  }
  const allRatios = [...ratios.values()].flat();
  const perFlop = (year: string) => median(ratios.get(year)?.length ? ratios.get(year)! : allRatios);

  const sorted = [...rows].sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  const lastByLab = new Map<string, number>();
  const out: FrontierModel[] = [];
  for (const r of sorted) {
    let plotCostUsd: number;
    let plotBasis: FrontierModel["plotBasis"];
    if (r.trainingCostUsd) {
      plotCostUsd = r.trainingCostUsd;
      plotBasis = "reported";
    } else if (r.flop) {
      plotCostUsd = r.flop * perFlop(r.releaseDate.slice(0, 4));
      plotBasis = "from_flop";
    } else {
      plotCostUsd = lastByLab.get(family(r)) ?? median(out.slice(-20).map((m) => m.plotCostUsd));
      plotBasis = "tier";
    }
    if (r.source === "epoch") lastByLab.set(family(r), Math.max(lastByLab.get(family(r)) ?? 0, plotCostUsd));
    out.push({ ...r, plotCostUsd: Math.round(plotCostUsd), plotBasis });
  }
  return out;
}

/** Growth of the frontier: least-squares slope of log10 FLOP over time, along record-setting runs. */
function scalingPerYear(models: FrontierModel[]) {
  let best = 0;
  const records = models.filter((m) => m.flop && m.flop > best && (best = m.flop));
  if (records.length < 2) return "—";
  const xs = records.map((m) => Date.parse(m.releaseDate) / (365.25 * 86_400_000));
  const ys = records.map((m) => Math.log10(m.flop!));
  const mx = xs.reduce((a, b) => a + b) / xs.length;
  const my = ys.reduce((a, b) => a + b) / ys.length;
  const slope =
    xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return `${(10 ** slope).toFixed(1)}x/YR`;
}

function summarize(models: FrontierModel[], lastSynced: string): FrontierSummary {
  return {
    scalingPerYear: scalingPerYear(models),
    peakFlop: Math.max(0, ...models.map((m) => m.flop ?? 0)),
    topRunCost: Math.max(0, ...models.map((m) => m.trainingCostUsd ?? 0)),
    totalModels: models.length,
    lastSynced,
  };
}

/* ---------- Entry point ---------- */

let once: Promise<FrontierPayload> | null = null;

/** Both feeds merged, or the bundled snapshot when neither can be reached. */
export function getFrontierData(): Promise<FrontierPayload> {
  once ??= load();
  return once;
}

async function load(): Promise<FrontierPayload> {
  const now = Date.now();

  let rows: EpochRow[];
  let epochOk = true;
  try {
    rows = await fetchEpoch();
  } catch (error) {
    epochOk = false;
    console.warn("[frontier] Epoch AI unavailable, using the bundled snapshot:", (error as Error).message);
    rows = fallbackData.models as EpochRow[];
  }

  let liveRows: EpochRow[] = [];
  let inference: InferenceModel[];
  let liveOk = true;
  try {
    const catalog = await fetchCatalog();
    liveRows = liveLaunches(catalog, new Set(rows.map((r) => normalizeName(r.name))), now);
    inference = catalog.map(toInference);
  } catch (error) {
    liveOk = false;
    console.warn("[frontier] OpenRouter unavailable, using the bundled price snapshot:", (error as Error).message);
    inference = fallbackData.inference as InferenceModel[];
  }

  const models = withPlotCost([...rows, ...liveRows]);
  const status = epochOk && liveOk ? "live" : epochOk || liveOk ? "partial" : "fallback";
  return { summary: summarize(models, new Date(now).toISOString()), models, inference, status };
}
