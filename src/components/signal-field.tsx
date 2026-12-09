"use client";

import { useEffect, useRef } from "react";
import { githubContributions as data } from "@/data/github-contributions";

export type ContributionDay = { date: string; count: number };

const DAY_MS = 86_400_000;
const startMs = Date.parse(`${data.start}T00:00:00Z`);
const dateAt = (i: number) => new Date(startMs + i * DAY_MS);
const dayAt = (i: number): ContributionDay => ({
  date: dateAt(i).toISOString().slice(0, 10),
  count: data.counts[i],
});

/**
 * Signature header graphic: one year of real GitHub contributions, a week
 * per column, in GitHub's green ramp, with month labels along the top.
 *
 * Motion is kept quiet: the weeks sweep in once on load, squares near the
 * pointer lift slightly, and the day under the pointer gets an accent
 * outline and is reported through `onReadout`. Touch reads out a day on tap.
 *
 * Narrow screens show the most recent weeks that fit at a legible size.
 * Colors come from the --contrib-* tokens and are re-read on theme change.
 * Reduced motion skips the sweep and the lift.
 */
export function SignalField({
  className = "",
  onReadout,
}: {
  className?: string;
  onReadout?: (day: ContributionDay | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef(onReadout);
  useEffect(() => {
    readoutRef.current = onReadout;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const cv: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const DAYS = data.counts.length;
    const WEEKS = Math.ceil(DAYS / 7);
    const MIN_CELL = 8;
    const LABEL_H = 16;
    const LENS = 34;
    const SWEEP_MS = 700;

    let palette: string[] = [];
    let accent = "";
    let labelInk = "";
    let labelFont = "";
    let raf = 0;
    let width = 0;
    let height = 0;
    let gap = 3;
    let cell = 10;
    let cols = WEEKS;
    let firstWeek = 0;
    let sweepStart = -1;
    let swept = reduced.matches;
    const pointer = { x: -999, y: -999, tx: -999, ty: -999, active: false };
    let hovered = -1;

    function readTheme() {
      const cs = getComputedStyle(document.documentElement);
      palette = [0, 1, 2, 3, 4].map((l) => cs.getPropertyValue(`--contrib-${l}`).trim());
      accent = cs.getPropertyValue("--accent").trim();
      labelInk = cs.getPropertyValue("--text-muted").trim();
      const mono = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim();
      labelFont = `10px ${mono || "ui-monospace"}, ui-monospace, monospace`;
    }

    function resize() {
      width = cv.getBoundingClientRect().width;
      gap = width < 480 ? 2 : 3;
      // As many recent weeks as fit at a legible size, up to the whole year.
      cols = Math.max(1, Math.min(WEEKS, Math.floor((width + gap) / (MIN_CELL + gap))));
      firstWeek = WEEKS - cols;
      cell = (width - (cols - 1) * gap) / cols;
      height = LABEL_H + 7 * cell + 6 * gap;
      cv.style.height = `${height}px`;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(width * dpr));
      cv.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cellIndexAt = (x: number, y: number) => {
      const c = Math.floor(x / (cell + gap));
      const r = Math.floor((y - LABEL_H) / (cell + gap));
      if (y < LABEL_H || c < 0 || c >= cols || r < 0 || r > 6) return -1;
      const i = (firstWeek + c) * 7 + r;
      return i < DAYS ? i : -1;
    };

    function report() {
      const next = pointer.active ? cellIndexAt(pointer.tx, pointer.ty) : -1;
      if (next === hovered) return;
      hovered = next;
      readoutRef.current?.(next >= 0 ? dayAt(next) : null);
    }

    function drawMonths() {
      ctx.font = labelFont;
      ctx.fillStyle = labelInk;
      ctx.textBaseline = "top";
      let lastMonth = -1;
      let lastX = -Infinity;
      for (let c = 0; c < cols; c++) {
        // A month is labelled at the first week whose Sunday falls in it.
        const month = dateAt((firstWeek + c) * 7).getUTCMonth();
        if (month === lastMonth) continue;
        lastMonth = month;
        const x = c * (cell + gap);
        const label = dateAt((firstWeek + c) * 7).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
        // Skip a label that would collide with the previous one, and a
        // partial first month at the very left edge.
        if (x - lastX < 30 || (c === 0 && dateAt(firstWeek * 7).getUTCDate() > 7)) continue;
        if (x + ctx.measureText(label).width > width) continue;
        ctx.fillText(label, x, 1);
        lastX = x;
      }
    }

    function render(now: number) {
      ctx.clearRect(0, 0, width, height);
      drawMonths();

      const radius = Math.max(1.5, cell * 0.2);
      const progress = swept ? 1 : Math.min(1, Math.max(0, (now - sweepStart) / SWEEP_MS));
      if (progress >= 1) swept = true;

      for (let c = 0; c < cols; c++) {
        // Each week fades in shortly after the one to its left.
        const local = swept ? 1 : Math.min(1, Math.max(0, progress * 1.6 - (c / cols) * 0.6));
        if (local <= 0) continue;
        for (let r = 0; r < 7; r++) {
          const i = (firstWeek + c) * 7 + r;
          if (i >= DAYS) break;
          const level = Number(data.levels[i]);
          const cx = c * (cell + gap) + cell / 2;
          const cy = LABEL_H + r * (cell + gap) + cell / 2;

          let scale = 1;
          if (pointer.active && !reduced.matches) {
            const d = Math.hypot(cx - pointer.x, cy - pointer.y);
            if (d < LENS) scale += (1 - d / LENS) * 0.18;
          }
          const size = cell * scale;
          ctx.globalAlpha = local;
          ctx.fillStyle = palette[level];
          ctx.beginPath();
          ctx.roundRect(cx - size / 2, cy - size / 2, size, size, radius);
          ctx.fill();

          if (i === hovered) {
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = accent;
            ctx.beginPath();
            ctx.roundRect(cx - size / 2 - 1.5, cy - size / 2 - 1.5, size + 3, size + 3, radius + 1);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // Frames run only while something moves: the sweep, or the lift
    // easing toward the pointer. Otherwise the canvas sits still.
    function tick(now: number) {
      if (sweepStart < 0) sweepStart = now;
      pointer.x += (pointer.tx - pointer.x) * 0.35;
      pointer.y += (pointer.ty - pointer.y) * 0.35;
      render(now);
      const settling = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.5;
      raf = !swept || (pointer.active && settling) ? requestAnimationFrame(tick) : 0;
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function localPoint(e: PointerEvent) {
      const rect = cv.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      const p = localPoint(e);
      const inside = p.x >= 0 && p.y >= 0 && p.x <= width && p.y <= height;
      if (!inside && !pointer.active) return;
      if (!pointer.active) {
        pointer.x = p.x;
        pointer.y = p.y;
      }
      pointer.tx = p.x;
      pointer.ty = p.y;
      pointer.active = inside;
      report();
      kick();
    }

    function onPointerLeave() {
      pointer.active = false;
      report();
      kick();
    }

    function onPointerDown(e: PointerEvent) {
      if (e.pointerType !== "touch") return;
      // Touch has no hover: a tap reads out the day under the finger.
      const p = localPoint(e);
      pointer.x = pointer.tx = p.x;
      pointer.y = pointer.ty = p.y;
      pointer.active = true;
      report();
      kick();
    }

    readTheme();
    resize();
    if (swept) render(0);
    else kick();

    const themeObserver = new MutationObserver(() => {
      readTheme();
      render(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resizeObserver = new ResizeObserver(() => {
      resize();
      render(performance.now());
    });
    resizeObserver.observe(canvas);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    cv.addEventListener("pointerleave", onPointerLeave, { passive: true });
    cv.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      cv.removeEventListener("pointerleave", onPointerLeave);
      cv.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`GitHub contributions over the last year: ${data.total.toLocaleString("en-US")} in total.`}
      className={`block w-full touch-manipulation ${className}`}
    />
  );
}
