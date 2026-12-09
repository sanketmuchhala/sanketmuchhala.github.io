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
 * Canvas force graph over the generated knowledge graph. Restrained,
 * hardware-grade styling: hairline edges, ink-stroke nodes, the accent
 * reserved for selection and focus. Physics runs in a fixed virtual world;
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
    experience: 9,
    project: 7.5,
    capability: 6.5,
    domain: 6,
    technology: 4,
    repository: 3.5,
  };
  const boost = Math.min(2, s.degree * 0.18) + (s.node.rank ? s.node.rank * 0.2 : 0);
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

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) =>
    cs.getPropertyValue(name).trim() || fallback;
  return {
    ink: v("--text-primary", "#111113"),
    secondary: v("--text-secondary", "#52525b"),
    muted: v("--text-muted", "#6b6b74"),
    surface: v("--surface", "#ffffff"),
    accent: v("--accent", "#2563eb"),
    edge: v("--canvas-stroke", "rgba(17,17,19,0.14)"),
    edgeStrong: v("--canvas-stroke-strong", "rgba(17,17,19,0.42)"),
    mono: v("--font-mono", "ui-monospace, monospace"),
  };
}

export function SkillGraph({ data }: { data: SkillMapData }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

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
    ui.current.selectedId = selectedId;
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

    function fitBounds(set: Set<string>, pad = 60) {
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
          const force = (2600 * alpha) / d2;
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
        const rest = 64;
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
        s.vx = (s.vx + (WORLD_W / 2 - s.x) * 0.001 * alpha) * 0.82;
        s.vy = (s.vy + (WORLD_H / 2 - s.y) * 0.001 * alpha) * 0.82;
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
        ctx.globalAlpha = inFocus ? 0.4 : q && matches.size > 0 ? 0.25 : 1;
        ctx.beginPath();
        ctx.moveTo(sa.x, sa.y);
        ctx.lineTo(sb.x, sb.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Nodes.
      const labelQueue: { s: SimNode; x: number; y: number; r: number; hot: boolean }[] = [];
      for (const s of simNodes) {
        if (!visible.has(s.node.id)) continue;
        const { x, y } = worldToScreen(s.x, s.y);
        const r = radiusFor(s) * Math.min(1.4, Math.max(0.7, k * 0.9));
        const isSel = u.selectedId === s.node.id;
        const isHover = u.hoverId === s.node.id;
        const inStory = Boolean(u.story?.ids.has(s.node.id));
        const dimmed = (q && matches.size > 0 && !matches.has(s.node.id)) || (focus.size > 0 && !focus.has(s.node.id));

        ctx.globalAlpha = dimmed ? 0.1 : 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? p.accent : p.surface;
        ctx.fill();
        ctx.strokeStyle = isSel || isHover || inStory ? p.accent : p.edgeStrong;
        ctx.lineWidth = isSel ? 1.6 : 1;
        ctx.stroke();

        if (isSel) {
          const pulse = reduced.matches ? 0 : Math.sin(now / 320) * 1.6;
          ctx.beginPath();
          ctx.arc(x, y, r + 4.5 + pulse, 0, Math.PI * 2);
          ctx.strokeStyle = p.accent;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        const wantsLabel =
          isSel ||
          isHover ||
          matches.has(s.node.id) ||
          (k > 1.05 && (s.node.tier === "core" || s.node.type === "project" || s.node.type === "experience"));
        if (wantsLabel) labelQueue.push({ s, x, y, r, hot: isSel || isHover || matches.has(s.node.id) });
      }
      ctx.globalAlpha = 1;

      // Labels: hottest first, capped so dense zoom stays legible.
      labelQueue.sort((a, b) => Number(b.hot) - Number(a.hot));
      ctx.font = `10px ${p.mono}`;
      ctx.textBaseline = "middle";
      const shown: { x: number; y: number }[] = [];
      const maxLabels = 70;
      for (let i = 0; i < Math.min(maxLabels, labelQueue.length); i++) {
        const { s, x, y, r, hot } = labelQueue[i];
        const lx = x + r + 4;
        const ly = y;
        if (!hot && shown.some((t) => Math.abs(t.x - lx) < 56 && Math.abs(t.y - ly) < 12)) continue;
        shown.push({ x: lx, y: ly });
        ctx.fillStyle = hot ? p.ink : p.secondary;
        ctx.fillText(s.node.name, lx, ly);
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

    const resizeObserver = new ResizeObserver(resize);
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
        state.target = { cx: s.x, cy: s.y, k: Math.max(state.target.k, 1.7) };
        if (reduced.matches) state.cam = { ...state.target };
      },
      frameVisible: () => fitBounds(computeVisible(ui.current)),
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
    let lastSignature = "";
    const unfocusTimer = setInterval(() => {
      const sig = `${ui.current.view}|${ui.current.filter}`;
      if (sig !== lastSignature) {
        lastSignature = sig;
        fitBounds(computeVisible(ui.current));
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
  const selectedName = selected?.name;
  const neighbors = useMemo(() => {
    if (!effectiveId) return [];
    const list = adjacency.get(effectiveId) ?? [];
    return [...list]
      .filter(({ other }) => byId.has(other))
      .sort((a, b) => Number(isSubject(byId.get(b.other)!)) - Number(isSubject(byId.get(a.other)!)))
      .slice(0, 10);
  }, [effectiveId, adjacency, byId]);

  const typeCounts = useMemo(() => {
    const tiers = views.find((v) => v.id === view)!.tiers;
    const pred = filters.find((f) => f.id === filter)!.pred;
    const visible = data.nodes.filter(
      (n) => (tiers.has(n.tier) || expanded.has(n.id)) && pred(n),
    );
    const counts = new Map<string, number>();
    for (const n of visible) counts.set(n.type, (counts.get(n.type) ?? 0) + 1);
    return counts;
  }, [data, view, filter, expanded]);

  const [copied, setCopied] = useState(false);

  /* ── Deep links: parse once on mount, write back on change ── */
  useEffect(() => {
    // Defer so the initial parse never runs during the render phase.
    const t = setTimeout(() => {
      const p = new URLSearchParams(window.location.search);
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

  /* ── Story walkthrough: the current stop drives the camera ── */
  useEffect(() => {
    if (story && storyStopId) api.current?.frameNode(storyStopId);
  }, [story, storyStopId]);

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

  return (
    <section aria-label="Interactive knowledge graph" className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-3">
        <div role="group" aria-label="Graph view" className="flex gap-3 font-mono text-xs">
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
        <input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter nodes… (f)"
          aria-label="Filter nodes by name or description"
          className="min-w-40 flex-1 rounded-md border border-border bg-transparent px-2.5 py-1.5 font-mono text-xs text-primary outline-none placeholder:text-muted sm:max-w-56"
        />
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setQuery("");
          }}
          className="font-mono text-xs text-muted transition-colors hover:text-primary"
        >
          Reset
        </button>
      </div>

      <div
        role="group"
        aria-label="Filter by node type"
        className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px]"
      >
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`transition-colors ${
              filter === f.id ? "text-primary" : "text-muted hover:text-secondary"
            }`}
          >
            {f.label.toLowerCase()}
            <span className="ml-1 tabular-nums text-muted/70">
              {f.id === "all"
                ? data.nodes.length
                : data.nodes.filter(f.pred).length}
            </span>
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label="Story walkthroughs"
        className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-border pb-3 font-mono text-[11px]"
      >
        <span className="text-muted/70">Stories</span>
        {stories.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={storyId === s.id}
            onClick={() => {
              setStep(0);
              setStoryId(storyId === s.id ? null : s.id);
            }}
            className={`transition-colors ${
              storyId === s.id ? "text-primary" : "text-muted hover:text-secondary"
            }`}
          >
            {s.name.toLowerCase()}
          </button>
        ))}
      </div>

      <div
        ref={wrapRef}
        className="relative h-[54vh] min-h-88 overflow-hidden rounded-lg border border-border sm:h-[62vh]"
      >
        <canvas
          ref={canvasRef}
          role="application"
          tabIndex={0}
          onKeyDown={onCanvasKey}
          aria-label="Force-directed graph. Hover to identify nodes; click to open details; arrow keys move between nodes."
          className="block h-full w-full touch-none"
        />
        {story ? (
          <div
            className={`absolute inset-x-3 bottom-3 items-center gap-3 rounded-lg border border-border bg-surface px-3.5 py-2.5 shadow-sm sm:inset-x-auto sm:bottom-4 sm:left-4 sm:max-w-md ${
              selected ? "hidden sm:flex" : "flex"
            }`}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-primary">{story.name}</p>
              <p className="truncate font-mono text-[10px] text-muted tabular-nums">
                {Math.min(step + 1, story.node_ids.length)} / {story.node_ids.length}
                {selectedName ? ` · ${selectedName}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                aria-label="Previous stop"
                className="rounded-md border border-border px-2 py-1 font-mono text-xs text-secondary transition-colors hover:text-primary disabled:opacity-40"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(story.node_ids.length - 1, s + 1))}
                disabled={step >= story.node_ids.length - 1}
                aria-label="Next stop"
                className="rounded-md border border-border px-2 py-1 font-mono text-xs text-secondary transition-colors hover:text-primary disabled:opacity-40"
              >
                →
              </button>
              <button
                type="button"
                onClick={exitStory}
                aria-label="Exit story"
                className="rounded-md border border-border px-2 py-1 font-mono text-xs text-muted transition-colors hover:text-primary"
              >
                ×
              </button>
            </div>
          </div>
        ) : null}
        {selected ? (
          <aside className="absolute inset-x-3 bottom-3 max-h-[70%] overflow-y-auto rounded-lg border border-border bg-surface p-4 shadow-sm sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-4 sm:w-80 sm:max-h-none">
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
          </aside>
        ) : null}
        <p className="pointer-events-none absolute left-3 top-2 font-mono text-[10px] text-muted" aria-hidden="true">
          {hoverName ??
            `${typeCounts.get("project") ?? 0} projects · ${typeCounts.get("technology") ?? 0} technologies · ${typeCounts.get("capability") ?? 0} capabilities`}
        </p>
      </div>
      <p className="font-mono text-[11px] text-muted">
        Drag to pan · scroll to zoom · click for evidence · arrows hop nodes · f
        filters · esc clears
      </p>
    </section>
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
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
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
