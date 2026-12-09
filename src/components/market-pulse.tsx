"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { MarketPayload, MarketSeries, MarketSummary } from "@/lib/market";

const OPEN = 9 * 60 + 30;
const SESSION = 16 * 60 - OPEN;
const HEIGHT = 104;
/** Room above and below the curve, so the dot and pill never touch the edge. */
const PAD_Y = 10;
const PILL_H = 22;

const minuteOf = (timeEst: string) => {
  const [h, m] = timeEst.slice(0, 5).split(":").map(Number);
  return h * 60 + m - OPEN;
};

const fmtPrice = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function stripValue(s: MarketSummary) {
  if (s.isIndex) return s.price.toFixed(1);
  return `${s.changePercent >= 0 ? "+" : ""}${s.changePercent.toFixed(2)}%`;
}

/** Where the crosshair rests: 75% through a full session, else the latest bar. */
function restingIndex(series: MarketSeries) {
  const n = series.bars.length;
  if (!n) return 0;
  const last = minuteOf(series.bars[n - 1].timeEst);
  return last >= SESSION - 5 ? Math.round((n - 1) * 0.75) : n - 1;
}

function sessionLabel(series: MarketSeries) {
  if (series.session === "sample") return "sample session";
  const date = new Date(`${series.session}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const last = series.bars.at(-1)?.timeEst.slice(0, 5);
  return series.marketState === "REGULAR" && last ? `${date} · as of ${last}` : `${date} session`;
}

export function MarketPulse({ initial }: { initial: MarketPayload }) {
  const [symbol, setSymbol] = useState(initial.activeSeries.symbol);
  const [cache, setCache] = useState<Record<string, MarketSeries>>({
    [initial.activeSeries.symbol]: initial.activeSeries,
  });
  const [pending, setPending] = useState<string | null>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const [pillW, setPillW] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const cacheRef = useRef(cache);
  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  const series = cache[symbol] ?? initial.activeSeries;
  const bars = series.bars;

  const choose = useCallback(async (next: string) => {
    setScrub(null);
    if (cacheRef.current[next]) {
      setSymbol(next);
      return;
    }
    setPending(next);
    try {
      const res = await fetch(`/api/market/${next}.json`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as MarketPayload;
      setCache((c) => ({ ...c, [next]: data.activeSeries }));
      setSymbol(next);
    } catch {
      // Not prebuilt or offline: stay on the current chart.
    } finally {
      setPending((p) => (p === next ? null : p));
    }
  }, []);

  useEffect(() => {
    // The command palette switches symbols through the hash: /#chart=SPY.
    const fromHash = () => {
      const match = window.location.hash.match(/^#chart=([A-Za-z]{1,5})$/);
      if (match) void choose(match[1].toUpperCase());
    };
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [choose]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const update = () => setWidth(box.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const active = Math.min(scrub ?? restingIndex(series), Math.max(0, bars.length - 1));
  const bar = bars[active];
  const pillText = bar
    ? `${bar.timeEst} · ${series.symbol === "VIX" ? "" : "$"}${fmtPrice(bar.close)}`
    : "";

  useLayoutEffect(() => {
    if (pillRef.current) setPillW(pillRef.current.offsetWidth);
  }, [pillText]);

  // Scales: session minutes across, price range (with the previous close) down.
  const lo = Math.min(series.previousClose, ...bars.map((b) => b.low));
  const hi = Math.max(series.previousClose, ...bars.map((b) => b.high));
  const span = hi - lo || 1;
  const x = (i: number) => (minuteOf(bars[i].timeEst) / SESSION) * width;
  const y = (v: number) => PAD_Y + (1 - (v - lo) / span) * (HEIGHT - PAD_Y * 2);
  // Whiskers sit on whole pixels so a 1px line stays crisp.
  const crisp = (v: number) => Math.round(v) + 0.5;

  const line = (from: number, to: number) =>
    bars
      .slice(from, to + 1)
      .map((b, k) => `${k ? "L" : "M"}${x(from + k).toFixed(1)},${y(b.close).toFixed(1)}`)
      .join("");

  const fromPointer = (clientX: number) => {
    const box = boxRef.current;
    if (!box || !bars.length) return;
    const minute = ((clientX - box.getBoundingClientRect().left) / box.clientWidth) * SESSION;
    let best = 0;
    for (let i = 1; i < bars.length; i++) {
      if (Math.abs(minuteOf(bars[i].timeEst) - minute) < Math.abs(minuteOf(bars[best].timeEst) - minute)) {
        best = i;
      }
    }
    setScrub(best);
  };

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === "Escape") return setScrub(null);
    if (e.key === "Home") return setScrub(0);
    if (e.key === "End") return setScrub(bars.length - 1);
    if (!step) return;
    e.preventDefault();
    setScrub(Math.max(0, Math.min(bars.length - 1, active + step)));
  };

  const dotX = bar && width ? x(active) : 0;
  const dotY = bar ? y(bar.close) : 0;
  const pillLeft = Math.max(0, Math.min(width - pillW, dotX - pillW / 2));
  // Below the dot when there is room, otherwise above it.
  const pillTop = dotY + 8 + PILL_H <= HEIGHT ? dotY + 8 : dotY - 8 - PILL_H;

  return (
    <figure aria-label="Intraday market pulse">
      {/* Ticker strip: four symbols, each switches the chart. */}
      <div role="group" aria-label="Market symbols" className="grid grid-cols-4 font-mono text-[11px] tabular-nums">
        {initial.summaries.map((s, i) => {
          const selected = s.symbol === symbol;
          const tone = s.isIndex
            ? "text-secondary"
            : s.changePercent >= 0
              ? "text-[var(--mkt-up)]"
              : "text-[var(--mkt-down)]";
          return (
            <button
              key={s.symbol}
              type="button"
              aria-pressed={selected}
              onClick={() => void choose(s.symbol)}
              className={`group flex items-baseline gap-1.5 py-0.5 transition-opacity ${
                i === 0 ? "justify-self-start" : i === 3 ? "justify-self-end" : "justify-self-center"
              } ${pending === s.symbol ? "opacity-50" : ""}`}
            >
              <span
                className={`underline-offset-[5px] transition-colors ${
                  selected
                    ? "text-primary underline decoration-border"
                    : "text-muted group-hover:text-secondary"
                }`}
              >
                {s.symbol}
              </span>
              <span className={tone}>{stripValue(s)}</span>
            </button>
          );
        })}
      </div>

      <div
        ref={boxRef}
        tabIndex={0}
        role="slider"
        aria-label={`${series.symbol} intraday, 5-minute bars`}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, bars.length - 1)}
        aria-valuenow={active}
        aria-valuetext={pillText}
        onKeyDown={onKey}
        onPointerDown={(e) => fromPointer(e.clientX)}
        onPointerMove={(e) => fromPointer(e.clientX)}
        onPointerLeave={() => setScrub(null)}
        onPointerCancel={() => setScrub(null)}
        onBlur={() => setScrub(null)}
        className="relative mt-2 cursor-crosshair touch-pan-y select-none rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-accent"
        style={{ height: HEIGHT }}
      >
        {width > 0 && bars.length ? (
          <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true" className="block">
            {/* Previous close */}
            <line
              x1={0}
              x2={width}
              y1={crisp(y(series.previousClose))}
              y2={crisp(y(series.previousClose))}
              stroke="var(--border)"
              strokeWidth={1}
              shapeRendering="crispEdges"
            />
            <g key={series.symbol} className="mkt-reveal">
              {bars.map((b, i) => (
                <line
                  key={b.timeEst}
                  x1={crisp(x(i))}
                  x2={crisp(x(i))}
                  y1={y(b.high)}
                  y2={Math.max(y(b.low), y(b.high) + 1)}
                  stroke={i <= active ? "var(--mkt-ink)" : "var(--mkt-up)"}
                  strokeOpacity={0.45}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
              ))}
              <path d={line(0, active)} fill="none" stroke="var(--mkt-ink)" strokeWidth={1.35} strokeLinejoin="round" strokeLinecap="round" />
              {active < bars.length - 1 ? (
                <path d={line(active, bars.length - 1)} fill="none" stroke="var(--mkt-up)" strokeWidth={1.35} strokeLinejoin="round" strokeLinecap="round" />
              ) : null}
            </g>
            {/* Crosshair */}
            <line
              x1={crisp(dotX)}
              x2={crisp(dotX)}
              y1={0}
              y2={HEIGHT}
              stroke="var(--text-muted)"
              strokeWidth={1}
              strokeDasharray="2 3"
              shapeRendering="crispEdges"
              opacity={0.7}
            />
            <circle cx={dotX} cy={dotY} r={2} fill="var(--mkt-ink)" />
          </svg>
        ) : null}

        {bar ? (
          <span
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute whitespace-nowrap rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] leading-4 text-primary tabular-nums"
            style={{ left: pillLeft, top: pillTop, visibility: pillW && width ? "visible" : "hidden" }}
          >
            {pillText}
          </span>
        ) : null}
      </div>

      <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-muted tabular-nums" aria-hidden="true">
        <span>09:30</span>
        <span className="text-[10px]">
          {series.symbol} · {sessionLabel(series)}
        </span>
        <span>16:00</span>
      </div>
    </figure>
  );
}
