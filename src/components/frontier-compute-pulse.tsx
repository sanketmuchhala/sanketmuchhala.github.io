"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  LAB_LABEL,
  LAB_TABS,
  type FrontierModel,
  type FrontierPayload,
  type LabTab,
} from "@/data/frontier-labs";

const HEIGHT = 104;
const PAD_Y = 10;
const PILL_H = 22;
/** Estimation band drawn around each run, in powers of ten. */
const BAND_DEX = 0.25;
const START = Date.parse("2020-01-01");

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function money(usd: number) {
  if (usd >= 1e9) return `$${(usd / 1e9).toFixed(1)}B`;
  if (usd >= 1e6) return `$${(usd / 1e6).toFixed(usd >= 1e8 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (usd >= 1e3) return `$${Math.round(usd / 1e3)}K`;
  return `$${Math.round(usd)}`;
}

function flops(n: number) {
  const exp = Math.floor(Math.log10(n));
  return `${(n / 10 ** exp).toFixed(1)}e${exp} FLOP`;
}

const monthYear = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

function pillText(m: FrontierModel) {
  const name = m.name.toUpperCase();
  if (m.source === "live_launch") {
    const p = m.pricePer1M;
    return p ? `${name} · LIVE · $${p.prompt.toFixed(2)} + $${p.completion.toFixed(2)}/1M TOK` : `${name} · LIVE`;
  }
  const cost = m.plotBasis === "reported" ? money(m.plotCostUsd) : `~${money(m.plotCostUsd)}`;
  return [name, monthYear(m.releaseDate), cost, m.flop ? flops(m.flop) : null].filter(Boolean).join(" · ");
}

/** Runs that set a new cost record, oldest first: the frontier envelope. */
function envelope(models: FrontierModel[]) {
  let best = 0;
  return models.filter((m) => m.plotCostUsd > best && (best = m.plotCostUsd));
}

/**
 * The log scale's floor is the 5th percentile of plotted costs: a handful of
 * tiny research runs would otherwise flatten the frontier into the top edge.
 */
function scaleOf(all: FrontierModel[]) {
  const logs = all.map((m) => Math.log10(m.plotCostUsd)).sort((a, b) => a - b);
  const floor = logs[Math.floor(logs.length * 0.05)] ?? 0;
  return {
    lo: floor - BAND_DEX,
    hi: (logs.at(-1) ?? 1) + BAND_DEX,
    models: all.filter((m) => Math.log10(m.plotCostUsd) >= floor),
  };
}

export function FrontierComputePulse({ data }: { data: FrontierPayload }) {
  const { lo, hi, models } = useMemo(() => scaleOf(data.models), [data.models]);
  const [tab, setTab] = useState<LabTab>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [pillW, setPillW] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  const visible = useMemo(
    () => (tab === "all" ? models : models.filter((m) => m.lab === tab)),
    [models, tab],
  );
  const frontier = useMemo(() => envelope(visible), [visible]);

  // Hover wins, then an explicit pick, then the newest record-setting run.
  const active =
    visible.find((m) => m.id === hoverId) ??
    visible.find((m) => m.id === selectedId) ??
    frontier.at(-1) ??
    visible.at(-1);

  // The ⌘K palette steers the chart through the hash.
  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash;
      const lab = hash.match(/^#frontier=([a-z]+)$/)?.[1] as LabTab | undefined;
      if (lab && LAB_TABS.includes(lab)) {
        setTab(lab);
        setSelectedId(null);
      }
      const country = hash.match(/^#frontier-latest=(us|cn)$/)?.[1];
      if (country) {
        const latest = models.filter((m) => m.country === country.toUpperCase()).at(-1);
        setTab("all");
        setSelectedId(latest?.id ?? null);
      }
    };
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [models]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const update = () => setWidth(box.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const pill = active ? pillText(active) : "";
  useLayoutEffect(() => {
    if (pillRef.current) setPillW(pillRef.current.offsetWidth);
  }, [pill, width]);

  // Scales are fixed over every lab, so switching tabs never rescales the chart.
  const end = Date.parse(data.summary.lastSynced);
  const x = (date: string) => ((Date.parse(date) - START) / (end - START)) * width;
  const yLog = (v: number) => PAD_Y + (1 - (v - lo) / (hi - lo)) * (HEIGHT - PAD_Y * 2);
  const y = (usd: number) => yLog(Math.log10(usd));
  const crisp = (v: number) => Math.round(v) + 0.5;
  // Reference hairline at $10M, a familiar order of magnitude for a frontier run.
  const refLog = Math.min(hi, Math.max(lo, 7));

  const activeTime = active ? Date.parse(active.releaseDate) : end;
  const past = (m: FrontierModel) => Date.parse(m.releaseDate) <= activeTime;
  const pathOf = (pts: FrontierModel[]) =>
    pts.map((m, i) => `${i ? "L" : "M"}${x(m.releaseDate).toFixed(1)},${y(m.plotCostUsd).toFixed(1)}`).join("");
  // The record holds until today, so the envelope runs flat to the right edge.
  const today = new Date(end).toISOString().slice(0, 10);
  const last = frontier.at(-1);
  const line = last && last.releaseDate < today ? [...frontier, { ...last, releaseDate: today }] : frontier;
  const split = line.filter(past).length;
  const behind = line.slice(0, split);
  // The leading edge starts where the charcoal stops, so the line is continuous.
  const ahead = line.slice(Math.max(0, split - 1));

  const nearest = (clientX: number) => {
    const box = boxRef.current;
    if (!box || !visible.length) return null;
    const px = clientX - box.getBoundingClientRect().left;
    let best = visible[0];
    for (const m of visible) {
      if (Math.abs(x(m.releaseDate) - px) < Math.abs(x(best.releaseDate) - px)) best = m;
    }
    return best;
  };

  const onKey = (e: KeyboardEvent) => {
    if (!active) return;
    const i = visible.indexOf(active);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    let next: FrontierModel | undefined;
    if (step) next = visible[Math.max(0, Math.min(visible.length - 1, i + step))];
    if (e.key === "Home") next = visible[0];
    if (e.key === "End") next = visible.at(-1);
    if (!next) return;
    e.preventDefault();
    setSelectedId(next.id);
  };

  const dotX = active && width ? x(active.releaseDate) : 0;
  const dotY = active ? y(active.plotCostUsd) : 0;
  const pillLeft = Math.max(0, Math.min(width - pillW, dotX - pillW / 2));
  const pillTop = dotY + 9 + PILL_H <= HEIGHT ? dotY + 9 : dotY - 9 - PILL_H;
  const startYear = new Date(START).getUTCFullYear();
  const endYear = new Date(end).getUTCFullYear();

  return (
    <figure
      aria-label={`Frontier AI training cost since ${startYear}: ${data.summary.totalModels} US and Chinese models, frontier compute growing ${data.summary.scalingPerYear.toLowerCase()}.`}
    >
      {/* Lab filter strip */}
      <div
        role="group"
        aria-label="Filter by lab"
        className="flex justify-between gap-3 overflow-x-auto font-mono text-[10px] tracking-wide sm:text-[11px]"
      >
        {LAB_TABS.map((t) => {
          const on = t === tab;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setTab(t);
                setSelectedId(null);
              }}
              className={`flex shrink-0 items-center gap-1.5 py-0.5 transition-colors ${
                on ? "text-primary" : "text-muted hover:text-secondary"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full bg-[var(--mkt-up)] transition-opacity ${on ? "opacity-100" : "opacity-0"}`}
              />
              {LAB_LABEL[t]}
            </button>
          );
        })}
      </div>

      <div
        ref={boxRef}
        tabIndex={0}
        role="slider"
        aria-label="Frontier releases over time, training cost on a log scale"
        aria-valuemin={0}
        aria-valuemax={Math.max(0, visible.length - 1)}
        aria-valuenow={active ? visible.indexOf(active) : 0}
        aria-valuetext={pill}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          const m = nearest(e.clientX);
          if (m) setSelectedId(m.id);
        }}
        onPointerMove={(e) => setHoverId(nearest(e.clientX)?.id ?? null)}
        onPointerLeave={() => setHoverId(null)}
        onPointerCancel={() => setHoverId(null)}
        className="relative mt-2 cursor-crosshair touch-pan-y select-none rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-accent"
        style={{ height: HEIGHT }}
      >
        {width > 0 ? (
          <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true" className="block">
            <line
              x1={0}
              x2={width}
              y1={crisp(yLog(refLog))}
              y2={crisp(yLog(refLog))}
              stroke="var(--border)"
              strokeWidth={1}
              shapeRendering="crispEdges"
            />
            <text
              x={0}
              y={crisp(yLog(refLog)) - 3}
              textAnchor="start"
              className="fill-[var(--text-muted)] font-mono text-[9px]"
            >
              {money(10 ** refLog)}
            </text>

            {/* Every run, with its estimation band; other labs fade out. */}
            {models.map((m) => {
              const shown = tab === "all" || m.lab === tab;
              const cx = x(m.releaseDate);
              const log = Math.log10(m.plotCostUsd);
              const tone = past(m) ? "var(--mkt-ink)" : "var(--mkt-up)";
              return (
                <g key={m.id} style={{ opacity: shown ? 1 : 0, transition: "opacity 300ms ease" }}>
                  <line
                    x1={crisp(cx)}
                    x2={crisp(cx)}
                    y1={yLog(log + BAND_DEX)}
                    y2={yLog(log - BAND_DEX)}
                    stroke={tone}
                    strokeOpacity={0.3}
                    strokeWidth={1}
                    shapeRendering="crispEdges"
                  />
                  {m.source === "live_launch" && shown ? (
                    <circle cx={cx} cy={yLog(log)} r={1.25} fill="none" stroke="var(--mkt-up)" strokeWidth={1} className="fc-pulse" />
                  ) : null}
                  <circle cx={cx} cy={yLog(log)} r={1.25} fill={m.source === "live_launch" ? "var(--mkt-up)" : tone} />
                </g>
              );
            })}

            {/* Frontier envelope: charcoal up to the active release, sage beyond. */}
            <g key={tab} className="mkt-reveal">
              <path d={pathOf(behind)} fill="none" stroke="var(--mkt-ink)" strokeWidth={1.35} strokeLinejoin="round" strokeLinecap="round" />
              {ahead.length > 1 ? (
                <path d={pathOf(ahead)} fill="none" stroke="var(--mkt-up)" strokeWidth={1.35} strokeLinejoin="round" strokeLinecap="round" />
              ) : null}
            </g>

            {active ? (
              <>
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
                <circle cx={dotX} cy={dotY} r={2.25} fill="var(--mkt-up)" />
              </>
            ) : null}
          </svg>
        ) : null}

        {active ? (
          <span
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute max-w-full truncate whitespace-nowrap rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] leading-4 text-primary tabular-nums"
            style={{ left: pillLeft, top: pillTop, visibility: pillW && width ? "visible" : "hidden" }}
          >
            {pill}
          </span>
        ) : null}
      </div>

      <div className="mt-1 flex items-center justify-between gap-3 font-mono text-[11px] text-muted tabular-nums" aria-hidden="true">
        <span>{startYear}</span>
        <span className="truncate text-[10px]">data: epoch.ai + openrouter · auto-sync</span>
        <span>{endYear}</span>
      </div>
    </figure>
  );
}
