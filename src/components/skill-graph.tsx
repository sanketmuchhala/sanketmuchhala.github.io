"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildAdjacency,
  filters,
  hashSeed,
  isSubject,
  nodeTypeLabel,
  views,
  type FilterId,
  type SkillEdge,
  type SkillMapData,
  type SkillNode,
  type ViewId,
} from "@/data/skill-map";
import { ArrowUpRight } from "./icons";

/**
 * Canvas force graph over the generated knowledge graph. Shape and
 * category color identify nodes; selection highlights their connections.
 * Physics runs in a fixed virtual world;
 * a camera pans and zooms over it. All state lives in refs so the render
 * loop never re-mounts; React state only mirrors what the chrome
 * (toolbar, panel) needs.
 */

type SimNode = {
  node: SkillNode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pinned: boolean;
  degree: number;
};

type Cam = { cx: number; cy: number; k: number };
type Palette = {
  ink: string;
  secondary: string;
  muted: string;
  surface: string;
  accent: string;
  edge: string;
  edgeStrong: string;
  mono: string;
  nodes: Record<SkillNode["type"], string>;
};
type DragState =
  | { mode: "node"; id: string; sx: number; sy: number; moved: boolean }
  | { mode: "pan"; sx: number; sy: number; moved: boolean };
type SimState = {
  nodes: SimNode[];
  cam: Cam;
  target: Cam;
  alpha: number;
  palette: Palette;
  size: { w: number; h: number };
  drag: DragState | null;
  pinch: number | null;
};

const WORLD_W = 1100;
const WORLD_H = 700;
const K_MIN = 0.35;
/** Largest per-tick velocity, in world units, before integration. */
const MAX_SPEED = 6;
const K_MAX = 3.6;

const edgeTypeLabel: Record<string, string> = {
  USES: "uses",
  IMPLEMENTED_WITH: "built with",
  IMPLEMENTS: "implements",
  HAS_REPOSITORY: "repository",
  TARGETS_DOMAIN: "domain",
  DEPLOYED_ON: "deployed on",
  USED: "used by",
  DEMONSTRATES: "demonstrates",
  SHARES_PATTERN_WITH: "shares patterns with",
  EVOLVED_INTO: "evolved into",
};

const radiusFor = (s: SimNode) => {
  const base: Record<SkillNode["type"], number> = {
    experience: 6.5,
    project: 5.5,
    capability: 5,
    domain: 4.5,
    technology: 3,
    repository: 2.5,
  };
  // Busier nodes grow a little, capped so hubs never swamp the canvas.
  const boost = Math.min(1.6, s.degree * 0.08 + (s.node.rank ?? 0) * 0.1);
  return base[s.node.type] + boost;
};

const clusterKey = (n: SkillNode) =>
  n.type === "technology" ? `tech:${n.category ?? "other"}` : n.type;

/** Cluster wells laid out left-to-right: subjects left, supports right. */
const WELL_ORDER = [
  "experience",
  "project",
  "capability",
  "domain",
  "tech:language",
  "tech:ai-framework",
  "tech:model-provider",
  "tech:framework",
  "tech:database",
  "tech:cloud",
  "tech:infrastructure",
  "tech:dev-tooling",
  "tech:visualization",
  "repository",
];
const WELL_POS = new Map(
  WELL_ORDER.map((key, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return [key, { x: 170 + col * 290, y: 150 + row * 215 }] as const;
  }),
);

const nodeColor = (type: SkillNode["type"]) => `var(--map-${type})`;

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) =>
    cs.getPropertyValue(name).trim() || fallback;
  return {
    nodes: {
      experience: v("--map-experience", "#c3456f"),
      project: v("--map-project", "#7950c7"),
      capability: v("--map-capability", "#316bc0"),
      domain: v("--map-domain", "#aa7017"),
      technology: v("--map-technology", "#17836e"),
      repository: v("--map-repository", "#687b96"),
    },
    ink: v("--text-primary", "#111113"),
    secondary: v("--text-secondary", "#52525b"),
    muted: v("--text-muted", "#6b6b74"),
    surface: v("--surface", "#ffffff"),
    accent: v("--accent", "#1a7f37"),
    edge: v("--canvas-stroke", "rgba(17,17,19,0.14)"),
    edgeStrong: v("--canvas-stroke-strong", "rgba(17,17,19,0.42)"),
    // --font-mono is an unresolved var() at the root; canvas needs the
    // concrete family that next/font sets on the body.
    mono:
      getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() ||
      "ui-monospace, monospace",
  };
}

/**
 * Node type is encoded by both shape and color, matching the legend.
 * Subjects (projects, experience) are solid; supports are hollow or small.
 */
export const nodeShape: Record<SkillNode["type"], { shape: "circle" | "square" | "diamond"; solid: boolean }> = {
  experience: { shape: "square", solid: true },
  project: { shape: "circle", solid: true },
  capability: { shape: "diamond", solid: false },
  domain: { shape: "circle", solid: false },
  technology: { shape: "circle", solid: true },
  repository: { shape: "square", solid: false },
};

function tracePath(
  ctx: CanvasRenderingContext2D,
  shape: "circle" | "square" | "diamond",
  x: number,
  y: number,
  r: number,
) {
  ctx.beginPath();
  if (shape === "square") {
    const h = r * 0.86;
    ctx.rect(x - h, y - h, h * 2, h * 2);
  } else if (shape === "diamond") {
    const d = r * 1.18;
    ctx.moveTo(x, y - d);
    ctx.lineTo(x + d, y);
    ctx.lineTo(x, y + d);
    ctx.lineTo(x - d, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}

export function SkillGraph({
  data,
  generated,
  children,
}: {
  data: SkillMapData;
  /** Human date the graph data was generated. */
  generated: string;
  /** Server-rendered alphabetical list of technologies and skills. */
  children: React.ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");

  useEffect(() => {
    function syncFullscreen() {
      const expanded = document.fullscreenElement === sectionRef.current;
      setFullscreen(expanded);
      if (!expanded) fullscreenButtonRef.current?.focus();
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    setFullscreenError("");
    try {
      if (document.fullscreenElement === sectionRef.current) {
        await document.exitFullscreen();
      } else {
        await sectionRef.current?.requestFullscreen();
      }
    } catch {
      setFullscreenError("Fullscreen is unavailable in this browser.");
    }
  }

  const [view, setView] = useState<ViewId>("core");
  const [filter, setFilter] = useState<FilterId>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverName, setHoverName] = useState<string | null>(null);
  const [storyId, setStoryId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const api = useRef<{
    frameNode: (id: string) => void;
    frameVisible: () => void;
    frameSet: (ids: ReadonlySet<string>) => void;
  } | null>(null);

  const byId = useMemo(() => new Map(data.nodes.map((n) => [n.id, n])), [data]);
  const adjacency = useMemo(() => buildAdjacency(data.edges), [data]);
  const stories = data.story_modes;

  const degrees = useMemo(() => {
    const d = new Map<string, number>();
    for (const e of data.edges) {
      d.set(e.source, (d.get(e.source) ?? 0) + 1);
      d.set(e.target, (d.get(e.target) ?? 0) + 1);
    }
    return d;
  }, [data]);

  /* ── Everything the render loop needs, mirrored into one ref ── */
  const story = storyId ? stories.find((s) => s.id === storyId) : undefined;
  const storyData = useMemo(() => {
    if (!story) return null;
    const ids = new Set(story.node_ids.filter((id) => byId.has(id)));
    const path = new Set<string>();
    for (let i = 0; i + 1 < story.node_ids.length; i++) {
      path.add(`${story.node_ids[i]}|${story.node_ids[i + 1]}`);
    }
    return { ids, path };
  }, [story, byId]);
  // Story stops are revealed regardless of tier while their story runs.
  const expanded: ReadonlySet<string> = useMemo(
    () => storyData?.ids ?? new Set<string>(),
    [storyData],
  );
  // While a story runs, its current stop is the effective selection.
  const storyStopId = story
    ? story.node_ids[Math.min(step, Math.max(0, story.node_ids.length - 1))]
    : null;
  const effectiveId =
    story && storyStopId && byId.has(storyStopId) ? storyStopId : selectedId;

  const ui = useRef({
    view: "core" as ViewId,
    filter: "all" as FilterId,
    query: "",
    selectedId: null as string | null,
    hoverId: null as string | null,
    expanded: new Set<string>() as ReadonlySet<string>,
    story: null as { ids: ReadonlySet<string>; path: ReadonlySet<string> } | null,
  });
  useEffect(() => {
    ui.current.view = view;
    ui.current.filter = filter;
    ui.current.query = query;
    ui.current.selectedId = effectiveId;
    ui.current.expanded = expanded;
    ui.current.story = storyData;
  });

  const sim = useRef<SimState | null>(null);

  /* ── Derived: which nodes are visible ── */
  function computeVisible(u: {
    view: ViewId;
    filter: FilterId;
    expanded: ReadonlySet<string>;
  }) {
    const tiers = views.find((v) => v.id === u.view)!.tiers;
    const pred = filters.find((f) => f.id === u.filter)!.pred;
    const set = new Set<string>();
    for (const n of data.nodes) {
      if ((tiers.has(n.tier) || u.expanded.has(n.id)) && pred(n)) set.add(n.id);
    }
    // Category filters pull in the subject nodes their matches attach to.
    if (u.filter !== "all" && u.filter !== "project" && u.filter !== "experience") {
      for (const e of data.edges) {
        const s = byId.get(e.source);
        const t = byId.get(e.target);
        if (!s || !t) continue;
        const inTier = (n: SkillNode) => tiers.has(n.tier) || u.expanded.has(n.id);
        if (set.has(e.source) && isSubject(t) && inTier(t) && pred(t)) set.add(e.target);
        if (set.has(e.target) && isSubject(s) && inTier(s) && pred(s)) set.add(e.source);
      }
    }
    return set;
  }

  /* ── One-time setup: sim nodes, physics, camera, render loop ── */
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx: CanvasRenderingContext2D = context;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const simNodes: SimNode[] = data.nodes.map((node) => {
      const key = clusterKey(node);
      const well = WELL_POS.get(key) ?? { x: WORLD_W / 2, y: WORLD_H / 2 };
      const a = hashSeed(node.id) * Math.PI * 2;
      const r = 30 + hashSeed(node.id + "!") * 70;
      return {
        node,
        x: well.x + Math.cos(a) * r,
        y: well.y + Math.sin(a) * r,
        vx: 0,
        vy: 0,
        pinned: false,
        degree: degrees.get(node.id) ?? 0,
      };
    });
    const byIdSim = new Map(simNodes.map((s) => [s.node.id, s]));

    const state: SimState = (sim.current = {
      nodes: simNodes,
      cam: { cx: WORLD_W / 2, cy: WORLD_H / 2, k: 1 },
      target: { cx: WORLD_W / 2, cy: WORLD_H / 2, k: 1 },
      alpha: 0,
      palette: readPalette(),
      size: { w: 0, h: 0 },
      drag: null,
      pinch: null,
    });

    const worldToScreen = (wx: number, wy: number) => ({
      x: (wx - state.cam.cx) * state.cam.k + state.size.w / 2,
      y: (wy - state.cam.cy) * state.cam.k + state.size.h / 2,
    });
    const screenToWorld = (sx: number, sy: number) => ({
      x: (sx - state.size.w / 2) / state.cam.k + state.cam.cx,
      y: (sy - state.size.h / 2) / state.cam.k + state.cam.cy,
    });

    function fitBounds(set: ReadonlySet<string>, pad = 28) {
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      for (const s of simNodes) {
        if (!set.has(s.node.id)) continue;
        minX = Math.min(minX, s.x);
        minY = Math.min(minY, s.y);
        maxX = Math.max(maxX, s.x);
        maxY = Math.max(maxY, s.y);
      }
      if (!Number.isFinite(minX)) return;
      const w = Math.max(120, maxX - minX + pad * 2);
      const h = Math.max(120, maxY - minY + pad * 2);
      const k = Math.min(K_MAX, Math.max(K_MIN, Math.min(state.size.w / w, state.size.h / h)));
      state.target = {
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2,
        k,
      };
      if (reduced.matches) state.cam = { ...state.target };
    }

    function physicsTick() {
      const visible = computeVisible(ui.current);
      const live = simNodes.filter((s) => visible.has(s.node.id));
      const alpha = state.alpha;

      for (let i = 0; i < live.length; i++) {
        const a = live[i];
        for (let j = i + 1; j < live.length; j++) {
          const b = live[j];
          let dx = a.x - b.x;
          let dy = a.y - b.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 1) {
            dx = hashSeed(a.node.id + b.node.id) - 0.5;
            dy = 0.3;
            d2 = 1;
          }
          const d = Math.sqrt(d2);
          const force = (4200 * alpha) / d2;
          const fx = (dx / d) * force;
          const fy = (dy / d) * force;
          a.vx += fx;
          a.vy += fy;
          b.vx -= fx;
          b.vy -= fy;
        }
        // Gentle pull toward the cluster well.
        const key = clusterKey(a.node);
        const well = WELL_POS.get(key);
        if (well) {
          a.vx += (well.x - a.x) * 0.012 * alpha;
          a.vy += (well.y - a.y) * 0.012 * alpha;
        }
      }

      for (const e of data.edges) {
        const a = byIdSim.get(e.source);
        const b = byIdSim.get(e.target);
        if (!a || !b) continue;
        if (!visible.has(a.node.id) || !visible.has(b.node.id)) continue;
        const rest = 82;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        // Scale each link by its less-connected end, so hubs with dozens of
        // links don't sum to a pull the integrator can't absorb.
        const strength = 0.5 / Math.max(1, Math.min(a.degree, b.degree));
        const f = ((d - rest) / d) * strength * alpha;
        const fx = dx * f;
        const fy = dy * f;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      }

      for (const s of live) {
        if (s.pinned) {
          s.vx = 0;
          s.vy = 0;
          continue;
        }
        // Centering scales up for sparsely linked nodes, so a one-edge
        // technology can't drift off and force the camera to zoom out.
        const gravity = 0.001 + 0.004 / Math.max(1, s.degree);
        s.vx = (s.vx + (WORLD_W / 2 - s.x) * gravity * alpha) * 0.82;
        s.vy = (s.vy + (WORLD_H / 2 - s.y) * gravity * alpha) * 0.82;
        // Cap the step so one bad tick can never fling a node off the world.
        const speed = Math.hypot(s.vx, s.vy);
        if (speed > MAX_SPEED) {
          s.vx = (s.vx / speed) * MAX_SPEED;
          s.vy = (s.vy / speed) * MAX_SPEED;
        }
        s.x += s.vx * alpha * 8;
        s.y += s.vy * alpha * 8;
      }
    }

    function draw(now: number) {
      const { w, h } = state.size;
      const p = state.palette;
      const u = ui.current;
      const visible = computeVisible(u);
      const k = state.cam.k;

      const q = u.query.trim().toLowerCase();
      const matches = new Set<string>();
      if (q) {
        for (const s of simNodes) {
          const n = s.node;
          const hay = `${n.name} ${n.aliases?.join(" ") ?? ""} ${n.description ?? ""}`.toLowerCase();
          if (hay.includes(q)) matches.add(n.id);
        }
      }

      const focus = new Set<string>(u.story ? u.story.ids : []);
      if (!u.story && u.selectedId && visible.has(u.selectedId)) {
        focus.add(u.selectedId);
        for (const { other } of adjacency.get(u.selectedId) ?? []) {
          if (visible.has(other)) focus.add(other);
        }
      }

      ctx.clearRect(0, 0, w, h);

      // Story path, under everything else.
      if (u.story) {
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.5;
        for (const key of u.story.path) {
          const [aId, bId] = key.split("|");
          if (!visible.has(aId) || !visible.has(bId)) continue;
          const a = byIdSim.get(aId);
          const b = byIdSim.get(bId);
          if (!a || !b) continue;
          const sa = worldToScreen(a.x, a.y);
          const sb = worldToScreen(b.x, b.y);
          ctx.beginPath();
          ctx.moveTo(sa.x, sa.y);
          ctx.lineTo(sb.x, sb.y);
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        ctx.globalAlpha = 1;
      }

      // Edges.
      ctx.lineWidth = 1;
      for (const e of data.edges) {
        if (!visible.has(e.source) || !visible.has(e.target)) continue;
        const a = byIdSim.get(e.source)!;
        const b = byIdSim.get(e.target)!;
        const sa = worldToScreen(a.x, a.y);
        const sb = worldToScreen(b.x, b.y);
        const inFocus =
          focus.size > 0 && focus.has(e.source) && focus.has(e.target);
        ctx.strokeStyle = inFocus ? p.accent : p.edge;
        ctx.globalAlpha = inFocus
          ? 0.55
          : focus.size > 0 || (q && matches.size > 0)
            ? 0.3
            : 1;
        ctx.beginPath();
        ctx.moveTo(sa.x, sa.y);
        ctx.lineTo(sb.x, sb.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Nodes.
      const labelQueue: { s: SimNode; x: number; y: number; r: number; prio: number }[] = [];
      for (const s of simNodes) {
        if (!visible.has(s.node.id)) continue;
        const { x, y } = worldToScreen(s.x, s.y);
        const r = radiusFor(s) * Math.min(1.15, Math.max(0.75, k));
        const isSel = u.selectedId === s.node.id;
        const isHover = u.hoverId === s.node.id;
        const inStory = Boolean(u.story?.ids.has(s.node.id));
        const isMatch = matches.has(s.node.id);
        const inFocus = focus.has(s.node.id);
        const dimmed =
          (q && matches.size > 0 && !isMatch) || (focus.size > 0 && !inFocus);
        const { shape, solid } = nodeShape[s.node.type];
        const color = p.nodes[s.node.type];

        ctx.globalAlpha = dimmed ? 0.12 : 1;
        tracePath(ctx, shape, x, y, r);
        if (isSel) {
          ctx.fillStyle = color;
          ctx.fill();
        } else if (solid) {
          // A surface ring keeps overlapping solid marks separable.
          ctx.lineWidth = 2;
          ctx.strokeStyle = p.surface;
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.fill();
        } else {
          ctx.fillStyle = p.surface;
          ctx.fill();
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = color;
          ctx.stroke();
        }
        if (!isSel && (isHover || inStory || isMatch)) {
          tracePath(ctx, shape, x, y, r + 2.5);
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = color;
          ctx.stroke();
        }

        if (isSel) {
          const pulse = reduced.matches ? 0 : Math.sin(now / 320) * 1.6;
          ctx.beginPath();
          ctx.arc(x, y, r + 5 + pulse, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        if (dimmed) continue;
        // Label priority: what the visitor is pointing at, then the
        // selection's neighborhood, then subjects, then zoomed-in detail.
        let prio = 0;
        if (isSel || isHover) prio = 5;
        else if (isMatch) prio = 4;
        else if (focus.size > 0 && inFocus) prio = 3;
        else if (s.node.type === "experience" || s.node.type === "project") prio = 2;
        else if (k > 1.3 && s.node.tier === "core") prio = 1;
        if (prio > 0) labelQueue.push({ s, x, y, r, prio });
      }
      ctx.globalAlpha = 1;

      // Labels: highest priority first; lower ones yield to any overlap.
      labelQueue.sort((a, b) => b.prio - a.prio || b.s.degree - a.s.degree);
      ctx.font = `10px ${p.mono}`;
      ctx.textBaseline = "middle";
      const boxes: { x: number; y: number; w: number }[] = [];
      for (const { s, x, y, r, prio } of labelQueue) {
        const text = s.node.name;
        const tw = ctx.measureText(text).width;
        let lx = x + r + 4;
        if (lx + tw > w - 4) lx = x - r - 4 - tw;
        const hit = boxes.some(
          (b) => lx < b.x + b.w + 6 && lx + tw + 6 > b.x && Math.abs(b.y - y) < 12,
        );
        if (hit && prio < 4) continue;
        boxes.push({ x: lx, y, w: tw });
        // A surface halo keeps labels legible over edges.
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.strokeStyle = p.surface;
        ctx.strokeText(text, lx, y);
        ctx.fillStyle = prio >= 3 ? p.ink : p.secondary;
        ctx.fillText(text, lx, y);
      }
    }

    let raf = 0;
    let running = true;
    const loop = (now: number) => {
      if (!running) return;
      // Ease the camera toward its target.
      const ease = reduced.matches ? 1 : 0.16;
      state.cam.cx += (state.target.cx - state.cam.cx) * ease;
      state.cam.cy += (state.target.cy - state.cam.cy) * ease;
      state.cam.k += (state.target.k - state.cam.k) * ease;

      if (state.alpha > 0.004) {
        physicsTick();
        state.alpha *= 0.985;
      }
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const wake = (a = 0.2) => {
      state.alpha = Math.max(state.alpha, a);
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.size = { w: rect.width, h: rect.height };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Until the visitor pans or zooms, keep the camera fitted to the box,
    // which settles its final height only after first layout.
    let userMoved = false;
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (userMoved) return;
      if (ui.current.story) fitBounds(ui.current.story.ids, 48);
      else fitBounds(computeVisible(ui.current));
    });
    resizeObserver.observe(wrap);
    resize();

    // Warm-up: settle the layout before first paint.
    state.alpha = 1;
    for (let i = 0; i < 220; i++) physicsTick();
    state.alpha = 0;
    fitBounds(computeVisible(ui.current));
    if (!reduced.matches) state.cam = { cx: WORLD_W / 2, cy: WORLD_H / 2, k: 0.85 };

    // Imperative handles for the React layer (stories, deep links, keys).
    api.current = {
      frameNode: (id: string) => {
        const s = byIdSim.get(id);
        if (!s) return;
        // Pan to the node; zoom only enough to read it, keeping its context.
        state.target = { cx: s.x, cy: s.y, k: Math.max(state.target.k, 1.15) };
        if (reduced.matches) state.cam = { ...state.target };
      },
      frameVisible: () => fitBounds(computeVisible(ui.current)),
      frameSet: (ids: ReadonlySet<string>) => fitBounds(ids, 48),
    };

    const visibleAt = () => computeVisible(ui.current);

    const nearest = (sx: number, sy: number) => {
      const wpt = screenToWorld(sx, sy);
      const visible = visibleAt();
      let best: SimNode | null = null;
      let bestD = 16 / state.cam.k;
      for (const s of simNodes) {
        if (!visible.has(s.node.id)) continue;
        const d = Math.hypot(s.x - wpt.x, s.y - wpt.y);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      return best;
    };

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const hit = nearest(sx, sy);
      if (hit) {
        state.drag = { mode: "node", id: hit.node.id, sx, sy, moved: false };
        hit.pinned = true;
      } else {
        state.drag = { mode: "pan", sx, sy, moved: false };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const drag = state.drag;

      if (drag?.mode === "node") {
        const s = byIdSim.get(drag.id!);
        if (s) {
          const wpt = screenToWorld(sx, sy);
          s.x = wpt.x;
          s.y = wpt.y;
          s.vx = 0;
          s.vy = 0;
          wake(0.12);
        }
        drag.moved = true;
        return;
      }
      if (drag?.mode === "pan") {
        const dx = sx - drag.sx;
        const dy = sy - drag.sy;
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
        if (drag.moved) {
          userMoved = true;
          state.target.cx -= dx / state.cam.k;
          state.target.cy -= dy / state.cam.k;
          state.cam.cx -= dx / state.cam.k;
          state.cam.cy -= dy / state.cam.k;
          drag.sx = sx;
          drag.sy = sy;
        }
        return;
      }

      const hit = nearest(sx, sy);
      const hoverId = hit?.node.id ?? null;
      if (hoverId !== ui.current.hoverId) {
        ui.current.hoverId = hoverId;
        setHoverName(hit?.node.name ?? null);
        canvas.style.cursor = hit ? "pointer" : "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const drag = state.drag;
      if (drag?.mode === "node") {
        const s = byIdSim.get(drag.id!);
        if (s && !drag.moved) {
          // Clicking a node takes over from any running story.
          setStoryId(null);
          setSelectedId((prev) => (prev === s.node.id ? prev : s.node.id));
        }
        wake(0.15);
      } else if (drag?.mode === "pan" && !drag.moved) {
        // Plain click on empty space clears the focus.
        setSelectedId(null);
      }
      state.drag = null;
      canvas.releasePointerCapture(e.pointerId);
    };

    const onDblClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const hit = nearest(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        hit.pinned = false;
        wake(0.25);
      } else {
        fitBounds(visibleAt());
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      userMoved = true;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = screenToWorld(sx, sy);
      const factor = Math.exp(-e.deltaY * 0.0012);
      state.target.k = Math.min(K_MAX, Math.max(K_MIN, state.target.k * factor));
      state.cam.k = state.target.k;
      // Keep the cursor anchored over the same world point.
      const after = screenToWorld(sx, sy);
      state.target.cx += before.x - after.x;
      state.target.cy += before.y - after.y;
      state.cam.cx = state.target.cx;
      state.cam.cy = state.target.cy;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("dblclick", onDblClick);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    const themeObserver = new MutationObserver(() => {
      state.palette = readPalette();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const visibility = new IntersectionObserver(([entry]) => {
      const on = entry.isIntersecting;
      if (on && !running) {
        running = true;
        raf = requestAnimationFrame(loop);
      } else if (!on && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    visibility.observe(canvas);

    raf = requestAnimationFrame(loop);

    // Re-fit when the view or filter materially changes the node count.
    // The warm-up above settled exactly this view and filter.
    let lastSignature = `${ui.current.view}|${ui.current.filter}`;
    const unfocusTimer = setInterval(() => {
      const sig = `${ui.current.view}|${ui.current.filter}`;
      if (sig !== lastSignature) {
        lastSignature = sig;
        // Newly revealed nodes start at their cluster wells; settle them
        // now so the view never opens on an unrelaxed layout.
        state.alpha = 1;
        for (let i = 0; i < 160; i++) physicsTick();
        state.alpha = 0.08;
        // A running tour owns the camera.
        if (ui.current.story) fitBounds(ui.current.story.ids, 48);
        else fitBounds(computeVisible(ui.current));
      }
    }, 400);

    return () => {
      running = false;
      api.current = null;
      cancelAnimationFrame(raf);
      clearInterval(unfocusTimer);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("dblclick", onDblClick);
      canvas.removeEventListener("wheel", onWheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /* ── Selection helpers ── */
  const selected = effectiveId ? byId.get(effectiveId) : undefined;
  const neighbors = useMemo(() => {
    if (!effectiveId) return [];
    const list = adjacency.get(effectiveId) ?? [];
    return [...list]
      .filter(({ other }) => byId.has(other))
      .sort((a, b) => Number(isSubject(byId.get(b.other)!)) - Number(isSubject(byId.get(a.other)!)))
      .slice(0, 10);
  }, [effectiveId, adjacency, byId]);


  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<"graph" | "list">("graph");

  /** Per-filter counts within the current tier view, for the legend. */
  const filterCounts = useMemo(() => {
    const tiers = views.find((v) => v.id === view)!.tiers;
    const inTier = data.nodes.filter((n) => tiers.has(n.tier));
    return new Map(filters.map((f) => [f.id, inTier.filter(f.pred).length]));
  }, [data, view]);

  /* ── Deep links: parse once on mount, write back on change ── */
  const initialQuery = useRef<string | null>(null);
  useEffect(() => {
    // Capture the query once, before the write-back effect below replaces
    // it (Strict Mode re-runs this effect after that write); apply it a
    // tick later so state never updates during render.
    initialQuery.current ??= window.location.search;
    const p = new URLSearchParams(initialQuery.current);
    const t = setTimeout(() => {
      const v = p.get("view");
      if (v && views.some((x) => x.id === v)) setView(v as ViewId);
      const s = p.get("story");
      if (s && stories.some((x) => x.id === s)) {
        setStoryId(s);
      } else {
        const n = p.get("node");
        if (n && byId.has(n)) setSelectedId(n);
      }
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (view !== "core") p.set("view", view);
    if (storyId) p.set("story", storyId);
    else if (selectedId) p.set("node", selectedId);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [view, selectedId, storyId]);

  /* ── Story walkthrough: frame the whole tour once and hold the camera
     still while stepping, so stops are seen in relation to each other.
     Leaving a tour returns to the full view. ── */
  const hadStory = useRef(false);
  useEffect(() => {
    if (storyData) {
      hadStory.current = true;
      api.current?.frameSet(storyData.ids);
    } else if (hadStory.current) {
      hadStory.current = false;
      api.current?.frameVisible();
    }
  }, [storyData]);

  const exitStory = () => setStoryId(null);

  /* ── Keyboard: arrows hop between visible nodes ── */
  function moveSelection(dx: number, dy: number) {
    const st = sim.current;
    if (!st) return;
    const visible = computeVisible(ui.current);
    const toScreen = (wx: number, wy: number) => ({
      x: (wx - st.cam.cx) * st.cam.k + st.size.w / 2,
      y: (wy - st.cam.cy) * st.cam.k + st.size.h / 2,
    });
    const current =
      st.nodes.find((s) => s.node.id === selectedId && visible.has(s.node.id)) ??
      st.nodes.find((s) => visible.has(s.node.id));
    if (!current) return;
    const from = toScreen(current.x, current.y);
    let best: { id: string; score: number } | null = null;
    for (const s of st.nodes) {
      if (!visible.has(s.node.id) || s.node.id === current.node.id) continue;
      const at = toScreen(s.x, s.y);
      const vx = at.x - from.x;
      const vy = at.y - from.y;
      const dist = Math.hypot(vx, vy) || 1;
      const alignment = (vx * dx + vy * dy) / dist;
      if (alignment < 0.35) continue;
      const score = dist * (2 - alignment);
      if (!best || score < best.score) best = { id: s.node.id, score };
    }
    if (best) {
      setStoryId(null);
      setSelectedId(best.id);
      api.current?.frameNode(best.id);
    }
  }

  function onCanvasKey(e: React.KeyboardEvent) {
    if (e.key === "f" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      searchRef.current?.focus();
      return;
    }
    if (e.key === "Escape") {
      if (document.fullscreenElement === sectionRef.current) return;
      setSelectedId(null);
      exitStory();
      return;
    }
    const dir = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (dir) {
      e.preventDefault();
      moveSelection(dir[0], dir[1]);
    }
  }

  const copyLink = async () => {
    if (!effectiveId) return;
    const url = new URL(window.location.href);
    url.search = storyId
      ? `?story=${encodeURIComponent(storyId)}`
      : `?node=${encodeURIComponent(effectiveId)}`;
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable; nothing to confirm.
    }
  };

  const typeRows: { id: FilterId; type: SkillNode["type"]; label: string }[] = [
    { id: "experience", type: "experience", label: "Experience" },
    { id: "project", type: "project", label: "Projects" },
    { id: "capability", type: "capability", label: "Capabilities" },
    { id: "domain", type: "domain", label: "Domains" },
  ];
  const techChips: FilterId[] = ["language", "ai", "data", "cloud", "tool"];
  const techCount = data.nodes.filter(
    (n) => n.type === "technology" && views.find((v) => v.id === view)!.tiers.has(n.tier),
  ).length;
  const repoCount = data.nodes.filter(
    (n) => n.type === "repository" && views.find((v) => v.id === view)!.tiers.has(n.tier),
  ).length;
  const toggleFilter = (id: FilterId) => setFilter((f) => (f === id ? "all" : id));
  const filterLabel = (id: FilterId) => filters.find((f) => f.id === id)!.label.toLowerCase();

  return (
    <section ref={sectionRef} aria-labelledby="skill-map-heading" className="skill-map-section flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border pb-3">
        <h1 id="skill-map-heading" className="text-sm font-medium text-primary">
          Skill Map
        </h1>
        <div className="flex flex-wrap items-baseline gap-4 font-mono text-xs">
          {mode === "graph" ? (
            <div role="group" aria-label="Depth" className="flex gap-3">
              {views.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={view === v.id}
                  onClick={() => setView(v.id)}
                  className={`transition-colors ${
                    view === v.id ? "text-primary" : "text-muted hover:text-secondary"
                  }`}
                >
                  {v.label.toLowerCase()}
                </button>
              ))}
            </div>
          ) : null}
          {mode === "graph" ? <span aria-hidden="true" className="h-3 w-px self-center bg-border" /> : null}
          <div role="group" aria-label="Skill map view" className="flex gap-3">
            {(["graph", "list"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`capitalize transition-colors ${
                  mode === m ? "text-primary" : "text-muted hover:text-secondary"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            ref={fullscreenButtonRef}
            type="button"
            onClick={toggleFullscreen}
            aria-pressed={fullscreen}
            aria-label={fullscreen ? "Exit fullscreen skill map" : "Expand skill map to fullscreen"}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-secondary transition-colors hover:text-primary"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d={fullscreen ? "M1 5h4V1m10 4h-4V1M1 11h4v4m10-4h-4v4" : "M5 1H1v4m10-4h4v4M1 11v4h4m10-4v4h-4"} />
            </svg>
            {fullscreen ? "Exit fullscreen" : "Fullscreen"}
          </button>
        </div>
      </div>
      {fullscreenError ? <p role="status" className="mt-2 text-xs text-secondary">{fullscreenError}</p> : null}

      <div className="skill-map-panel relative mt-5 grid h-[34rem] grid-rows-[minmax(0,1fr)_13rem] overflow-hidden rounded-lg border border-border sm:h-[var(--figure-h)] sm:grid-cols-[minmax(0,1fr)_15.5rem] sm:grid-rows-1">
        <div ref={wrapRef} className="relative min-h-0 min-w-0">
          <canvas
            ref={canvasRef}
            role="application"
            tabIndex={0}
            onKeyDown={onCanvasKey}
            aria-label="Force-directed graph of skills and projects. Click a node for its evidence; arrow keys move between nodes. The List view lists technologies and skills."
            className="block h-full w-full touch-none outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
          />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (document.fullscreenElement === sectionRef.current) return;
                setQuery("");
                canvasRef.current?.focus();
              }
            }}
            placeholder="Search  f"
            aria-label="Search nodes by name or description"
            className="absolute left-2.5 top-2.5 w-36 rounded-md border border-border bg-surface/90 px-2 py-1 font-mono text-[11px] text-primary outline-none backdrop-blur placeholder:text-muted focus:border-secondary"
          />
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded bg-surface/85 px-1 font-mono text-[10px] text-muted"
          >
            {hoverName ?? "drag · scroll to zoom · click a node · ← → ↑ ↓"}
          </p>
        </div>

        <aside
          aria-label="Details"
          aria-live="polite"
          className="min-h-0 overflow-y-auto overscroll-contain border-t border-border p-4 sm:border-l sm:border-t-0"
        >
          {story ? (
            <div className="mb-4 space-y-2 border-b border-border pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                  Tour · {Math.min(step + 1, story.node_ids.length)} / {story.node_ids.length}
                </p>
                <button
                  type="button"
                  onClick={exitStory}
                  className="font-mono text-[10px] text-muted transition-colors hover:text-primary"
                >
                  esc ×
                </button>
              </div>
              <p className="text-sm font-medium text-primary">{story.name}</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setStep((v) => Math.max(0, v - 1))}
                  disabled={step === 0}
                  aria-label="Previous stop"
                  className="rounded-md border border-border px-2 py-0.5 font-mono text-xs text-secondary transition-colors hover:text-primary disabled:opacity-40"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => setStep((v) => Math.min(story.node_ids.length - 1, v + 1))}
                  disabled={step >= story.node_ids.length - 1}
                  aria-label="Next stop"
                  className="rounded-md border border-border px-2 py-0.5 font-mono text-xs text-secondary transition-colors hover:text-primary disabled:opacity-40"
                >
                  →
                </button>
              </div>
            </div>
          ) : null}

          {selected ? (
            <NodePanel
              node={selected}
              neighbors={neighbors}
              byId={byId}
              onJump={(id) => {
                setStoryId(null);
                setSelectedId(id);
                api.current?.frameNode(id);
              }}
              onClose={() => {
                setSelectedId(null);
                exitStory();
              }}
              onCopy={copyLink}
              copied={copied}
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-5 text-secondary">
                Projects, roles, and skills, each backed by evidence. Pick a node.
              </p>

              <div>
                <div className="flex items-baseline justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Show</p>
                  {filter !== "all" || query ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFilter("all");
                        setQuery("");
                      }}
                      className="font-mono text-[10px] text-muted transition-colors hover:text-primary"
                    >
                      reset
                    </button>
                  ) : null}
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {typeRows.map((row) => (
                    <li key={row.id}>
                      <LegendRow
                        type={row.type}
                        label={row.label}
                        count={filterCounts.get(row.id) ?? 0}
                        active={filter === row.id}
                        dim={filter !== "all" && filter !== row.id}
                        onClick={() => toggleFilter(row.id)}
                      />
                    </li>
                  ))}
                  <li>
                    <LegendRow
                      type="technology"
                      label="Technologies"
                      count={techCount}
                      active={techChips.includes(filter)}
                      dim={filter !== "all" && !techChips.includes(filter)}
                      onClick={() => toggleFilter("language")}
                    />
                    <div className="mt-0.5 flex flex-wrap gap-x-2 pl-5 font-mono text-[10px]">
                      {techChips.map((id) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={filter === id}
                          onClick={() => toggleFilter(id)}
                          className={`transition-colors ${
                            filter === id ? "text-primary underline underline-offset-2" : "text-muted hover:text-secondary"
                          }`}
                        >
                          {filterLabel(id)}
                        </button>
                      ))}
                    </div>
                  </li>
                  {repoCount > 0 ? (
                    <li>
                      <LegendRow type="repository" label="Repositories" count={repoCount} active={false} dim={filter !== "all"} />
                    </li>
                  ) : null}
                </ul>
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Tours</p>
                <ul className="mt-1">
                  {stories.map((st) => (
                    <li key={st.id}>
                      <button
                        type="button"
                        title={st.description.trim()}
                        onClick={() => {
                          setStep(0);
                          setStoryId(st.id);
                        }}
                        className="group flex w-full items-baseline justify-between gap-2 text-left"
                      >
                        <span className="truncate text-xs text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                          {st.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted tabular-nums">
                          {st.node_ids.length} stops
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="font-mono text-[10px] text-muted tabular-nums">
                {data.nodes.length} nodes · {data.edges.length} edges · {generated}
              </p>
            </div>
          )}
        </aside>

        {/* The technology and skill list, also available to assistive tech and crawlers. */}
        <div
          className={
            mode === "list"
              ? "absolute inset-0 overflow-y-auto overscroll-contain bg-surface p-4 sm:p-5"
              : "sr-only"
          }
        >
          {children}
        </div>
      </div>
    </section>
  );
}

function ShapeGlyph({ type }: { type: SkillNode["type"] }) {
  const { shape, solid } = nodeShape[type];
  const tech = type === "technology" || type === "repository";
  const small = tech;
  const common = solid
    ? { fill: "currentColor" }
    : { fill: "none", stroke: "currentColor", strokeWidth: 1.25 };
  return (
    <svg viewBox="0 0 12 12" className="size-3 shrink-0" style={{ color: nodeColor(type) }} aria-hidden="true">
      {shape === "square" ? (
        <rect x={small ? 3.5 : 2} y={small ? 3.5 : 2} width={small ? 5 : 8} height={small ? 5 : 8} {...common} />
      ) : shape === "diamond" ? (
        <path d="M6 1.2 10.8 6 6 10.8 1.2 6Z" {...common} />
      ) : (
        <circle cx="6" cy="6" r={small ? 2.5 : 4} {...common} />
      )}
    </svg>
  );
}

function LegendRow({
  type,
  label,
  count,
  active,
  dim,
  onClick,
}: {
  type: SkillNode["type"];
  label: string;
  count: number;
  active: boolean;
  dim: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <ShapeGlyph type={type} />
      <span className={`flex-1 truncate text-xs ${active ? "text-primary underline underline-offset-4" : "text-primary"}`}>
        {label}
      </span>
      <span className="font-mono text-[10px] text-muted tabular-nums">{count}</span>
    </>
  );
  const cls = `flex w-full items-center gap-2 py-0.5 text-left transition-opacity ${dim ? "opacity-45 hover:opacity-80" : ""}`;
  return onClick ? (
    <button type="button" aria-pressed={active} onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function NodePanel({
  node,
  neighbors,
  byId,
  onJump,
  onClose,
  onCopy,
  copied,
}: {
  node: SkillNode;
  neighbors: { edge: SkillEdge; other: string }[];
  byId: Map<string, SkillNode>;
  onJump: (id: string) => void;
  onClose: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const link = node.homepage ?? node.url;
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: nodeColor(node.type) }}>
            {nodeTypeLabel[node.type]} · {node.tier}
          </p>
          <p className="mt-0.5 font-medium text-primary">{node.name}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="-m-1 rounded p-1 text-muted transition-colors hover:text-primary"
        >
          <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>

      {node.description ? (
        <p className="text-sm leading-6 text-secondary">{node.description}</p>
      ) : null}
      {node.role || node.period ? (
        <p className="font-mono text-[11px] text-muted">
          {[node.role, node.period].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {node.primaryLanguage ? (
        <p className="font-mono text-[11px] text-muted">
          {node.primaryLanguage}
          {node.createdAt ? ` · since ${node.createdAt.slice(0, 4)}` : ""}
          {node.isFork ? " · fork" : ""}
        </p>
      ) : null}
      {node.evidenceNote ? (
        <p className="border-l border-border pl-3 font-mono text-[11px] leading-5 text-muted">
          {node.evidenceNote}
        </p>
      ) : null}

      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-primary underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary"
        >
          {link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
          <ArrowUpRight className="size-3 text-muted" />
        </a>
      ) : null}

      {neighbors.length > 0 ? (
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Connected</p>
          <ul className="mt-1.5 space-y-1">
            {neighbors.map(({ edge, other }) => {
              const target = byId.get(other);
              if (!target) return null;
              return (
                <li key={`${edge.source}-${edge.target}-${edge.type}`}>
                  <button
                    type="button"
                    onClick={() => onJump(other)}
                    className="group flex w-full items-baseline justify-between gap-3 text-left"
                  >
                    <span className="truncate text-sm text-primary underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-secondary">
                      {target.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-muted">
                      {edgeTypeLabel[edge.type] ?? edge.type.toLowerCase()}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onCopy}
        className="rounded-md border border-border px-2.5 py-1.5 font-mono text-[11px] text-muted transition-colors hover:text-primary"
      >
        {copied ? "Link copied" : "Copy deep link"}
      </button>
    </div>
  );
}
