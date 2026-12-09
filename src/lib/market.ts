import YahooFinance from "yahoo-finance2";

/**
 * Intraday market data for the homepage hero, fetched from Yahoo Finance
 * at build time. The site is a static export, so the scheduled deploy
 * workflow rebuilds it to keep these numbers fresh.
 */

export type MarketSummary = {
  symbol: string;
  price: number;
  changePercent: number;
  isIndex: boolean;
};

export type MarketBar = {
  timeEst: string;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type MarketSeries = {
  symbol: string;
  previousClose: number;
  marketState: string;
  /** Trading day the bars belong to, YYYY-MM-DD in New York. */
  session: string;
  bars: MarketBar[];
};

export type MarketPayload = {
  summaries: MarketSummary[];
  activeSeries: MarketSeries;
  /** "live" when Yahoo answered, "fallback" when the sample data was used. */
  source: "live" | "fallback";
  generatedAt: string;
};

/** The ticker strip, in display order. */
export const STRIP_SYMBOLS = ["NVDA", "SPY", "QQQ", "VIX"] as const;
/** Extra symbols prebuilt so they can be charted from the command palette. */
export const EXTRA_SYMBOLS = ["AAPL", "MSFT", "AMZN", "GOOGL", "META", "TSLA", "AMD"] as const;
export const MARKET_SYMBOLS: readonly string[] = [...STRIP_SYMBOLS, ...EXTRA_SYMBOLS];
export const DEFAULT_SYMBOL = "NVDA";

const INDEXES = new Set(["VIX"]);
const upstream = (symbol: string) => (INDEXES.has(symbol) ? `^${symbol}` : symbol);
const fromUpstream = (symbol: string) => symbol.replace(/^\^/, "");

const SESSION_OPEN = 9 * 60 + 30;
const SESSION_CLOSE = 16 * 60;
const round = (n: number) => Math.round(n * 100) / 100;

const nyParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Day and minute-of-day of a timestamp in New York time. */
function newYork(date: Date) {
  const p = Object.fromEntries(nyParts.formatToParts(date).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

const clock = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

let client: InstanceType<typeof YahooFinance> | null = null;
function yahoo() {
  client ??= new YahooFinance({ suppressNotices: ["yahooSurvey"] });
  return client;
}

async function fetchSummaries(): Promise<{ summaries: MarketSummary[]; states: Map<string, string> }> {
  const quotes = await yahoo().quote(STRIP_SYMBOLS.map(upstream));
  const states = new Map<string, string>();
  const summaries = STRIP_SYMBOLS.map((symbol) => {
    const q = quotes.find((x) => x.symbol === upstream(symbol));
    if (!q || q.regularMarketPrice == null) throw new Error(`No quote for ${symbol}`);
    states.set(symbol, q.marketState ?? "CLOSED");
    return {
      symbol,
      price: round(q.regularMarketPrice),
      changePercent: round(q.regularMarketChangePercent ?? 0),
      isIndex: INDEXES.has(symbol),
    };
  });
  return { summaries, states };
}

/**
 * The most recent regular session (09:30–16:00 New York) of 5-minute bars.
 * A week of bars is requested so weekends and holidays still land on the
 * last trading day; the previous close is the last bar of the day before.
 */
async function fetchSeries(symbol: string, marketState: string): Promise<MarketSeries> {
  const chart = await yahoo().chart(upstream(symbol), {
    interval: "5m",
    period1: new Date(Date.now() - 7 * 86_400_000),
  });
  const regular = chart.quotes
    .filter((q) => q.open != null && q.high != null && q.low != null && q.close != null)
    .map((q) => ({ q, ny: newYork(q.date) }))
    .filter(({ ny }) => ny.minute >= SESSION_OPEN && ny.minute < SESSION_CLOSE);
  const session = regular.at(-1)?.ny.day;
  if (!session) throw new Error(`No intraday bars for ${symbol}`);

  const prior = regular.filter(({ ny }) => ny.day < session).at(-1)?.q.close;
  const bars = regular
    .filter(({ ny }) => ny.day === session)
    .map(({ q, ny }) => ({
      timeEst: `${clock(ny.minute)} EST`,
      open: round(q.open!),
      high: round(q.high!),
      low: round(q.low!),
      close: round(q.close!),
    }));
  return {
    symbol: fromUpstream(chart.meta.symbol) || symbol,
    previousClose: round(prior ?? chart.meta.chartPreviousClose ?? bars[0].open),
    marketState,
    session,
    bars,
  };
}

let summariesOnce: ReturnType<typeof fetchSummaries> | null = null;
const seriesOnce = new Map<string, Promise<MarketSeries>>();

/** Summaries plus one symbol's session, falling back to sample data on any failure. */
export async function getMarketData(symbol: string = DEFAULT_SYMBOL): Promise<MarketPayload> {
  const wanted = MARKET_SYMBOLS.includes(symbol) ? symbol : DEFAULT_SYMBOL;
  try {
    summariesOnce ??= fetchSummaries();
    const { summaries, states } = await summariesOnce;
    if (!seriesOnce.has(wanted)) {
      seriesOnce.set(wanted, fetchSeries(wanted, states.get(wanted) ?? states.get("SPY") ?? "CLOSED"));
    }
    const activeSeries = await seriesOnce.get(wanted)!;
    return { summaries, activeSeries, source: "live", generatedAt: new Date().toISOString() };
  } catch (error) {
    console.warn(`[market] using fallback data for ${wanted}:`, (error as Error).message);
    // Drop a failed request so a later call can try again.
    summariesOnce = null;
    seriesOnce.delete(wanted);
    return fallback(wanted);
  }
}

/* ---------- Fallback: a fixed, believable session ---------- */

const SAMPLE: Record<string, { price: number; changePercent: number }> = {
  NVDA: { price: 142.89, changePercent: 2.84 },
  SPY: { price: 598.42, changePercent: 0.91 },
  QQQ: { price: 521.37, changePercent: 1.35 },
  VIX: { price: 13.4, changePercent: -4.2 },
};

/** Small deterministic PRNG so the fallback looks the same on every build. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function fallback(symbol: string): MarketPayload {
  const summaries = STRIP_SYMBOLS.map((s) => ({ symbol: s, ...SAMPLE[s], isIndex: INDEXES.has(s) }));
  const sample = SAMPLE[symbol] ?? { price: 100, changePercent: 0.8 };
  const previousClose = sample.price / (1 + sample.changePercent / 100);
  const rand = seeded([...symbol].reduce((h, c) => h * 31 + c.charCodeAt(0), 7));
  const count = (SESSION_CLOSE - SESSION_OPEN) / 5;
  const bars: MarketBar[] = [];
  let last = previousClose;
  for (let i = 0; i < count; i++) {
    // Drift toward the closing price, with a little noise and a midday lull.
    const target = previousClose + (sample.price - previousClose) * ((i + 1) / count);
    const noise = (rand() - 0.5) * previousClose * 0.0035 * (0.6 + Math.sin((i / count) * Math.PI));
    const close = i === count - 1 ? sample.price : last + (target - last) * 0.35 + noise;
    const spread = previousClose * (0.0006 + rand() * 0.0012);
    bars.push({
      timeEst: `${clock(SESSION_OPEN + i * 5)} EST`,
      open: round(last),
      high: round(Math.max(last, close) + spread),
      low: round(Math.min(last, close) - spread),
      close: round(close),
    });
    last = close;
  }
  return {
    summaries,
    activeSeries: {
      symbol,
      previousClose: round(previousClose),
      marketState: "CLOSED",
      session: "sample",
      bars,
    },
    source: "fallback",
    generatedAt: new Date(0).toISOString(),
  };
}
