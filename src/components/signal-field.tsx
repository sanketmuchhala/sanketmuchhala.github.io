"use client";

import { useEffect, useRef } from "react";
import { githubContributions as data } from "@/data/github-contributions";

export type ContributionDay = { date: string; count: number };

const DAY_MS = 86_400_000;
const startMs = Date.parse(`${data.start}T00:00:00Z`);
const dayAt = (i: number): ContributionDay => ({
  date: new Date(startMs + i * DAY_MS).toISOString().slice(0, 10),
  count: data.counts[i],
});

/**
 * Signature header graphic: one year of real GitHub contributions, a week
 * per column, drawn in GitHub's green ramp. A square's color is the data
 * and never changes; motion only scales and outlines squares:
 *
 * - squares near the pointer swell, like a lens over the year;
 * - a click or tap sends a ripple across the grid;
 * - with no pointer, a faint hotspot drifts on its own and empty days
 *   shimmer with a slow wave, so the graphic is never still;
 * - `onReadout` reports the day under the pointer.
 *
 * Narrow screens show the most recent weeks that fit at a legible size.
 * Colors come from the --contrib-* tokens and are re-read on theme change.
 * The loop pauses off-screen; reduced motion renders still frames that
 * still follow the pointer.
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
    const LENS = 70;
    const RIPPLE_SPEED = 520;
    const RIPPLE_LIFE = 1.4;

    let palette: string[] = [];
    let accent = "";
    let raf = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    let gap = 3;
    let cell = 10;
    let cols = WEEKS;
    let firstWeek = 0;
    let time = Math.random() * 400;
    const wanderSeed = Math.random() * 100;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    const ripples: { x: number; y: number; born: number }[] = [];
    let hovered = -1;

    function readTheme() {
      const cs = getComputedStyle(document.documentElement);
      palette = [0, 1, 2, 3, 4].map((l) => cs.getPropertyValue(`--contrib-${l}`).trim());
      accent = cs.getPropertyValue("--accent").trim();
    }

    function resize() {
      const rect = cv.getBoundingClientRect();
      width = rect.width;
      gap = width < 480 ? 2 : 3;
      // As many recent weeks as fit at a legible size, up to the whole year.
      cols = Math.max(1, Math.min(WEEKS, Math.floor((width + gap) / (MIN_CELL + gap))));
      firstWeek = WEEKS - cols;
      cell = (width - (cols - 1) * gap) / cols;
      height = 7 * cell + 6 * gap;
      cv.style.height = `${height}px`;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(width * dpr));
      cv.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cellIndexAt = (x: number, y: number) => {
      const c = Math.floor(x / (cell + gap));
      const r = Math.floor(y / (cell + gap));
      if (c < 0 || c >= cols || r < 0 || r > 6) return -1;
      const i = (firstWeek + c) * 7 + r;
      return i < DAYS ? i : -1;
    };

    function report() {
      const inside =
        pointer.active && pointer.tx >= 0 && pointer.ty >= 0 && pointer.tx <= width && pointer.ty <= height;
      const next = inside ? cellIndexAt(pointer.tx, pointer.ty) : -1;
      if (next === hovered) return;
      hovered = next;
      readoutRef.current?.(next >= 0 ? dayAt(next) : null);
    }

    function wanderPoint() {
      const t = time * 0.16 + wanderSeed;
      return {
        x: width * (0.5 + 0.42 * Math.sin(t * 0.9) * Math.cos(t * 0.31)),
        y: height * (0.5 + 0.4 * Math.sin(t * 0.67 + 1.3)),
      };
    }

    function render() {
      ctx.clearRect(0, 0, width, height);
      const strength = pointer.active ? 1 : 0.4;
      const radius = Math.max(2, cell * 0.22);

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < 7; r++) {
          const i = (firstWeek + c) * 7 + r;
          if (i >= DAYS) break;
          const level = Number(data.levels[i]);
          const cx = c * (cell + gap) + cell / 2;
          const cy = r * (cell + gap) + cell / 2;

          let scale = 1;
          const d = Math.hypot(cx - pointer.x, cy - pointer.y);
          if (d < LENS) {
            const fall = 1 - d / LENS;
            scale += fall * fall * 0.45 * strength;
          }
          let wave = 0;
          for (const rp of ripples) {
            const age = time - rp.born;
            const band = Math.exp(-((Math.hypot(cx - rp.x, cy - rp.y) - age * RIPPLE_SPEED) ** 2) / 700);
            wave = Math.max(wave, band * (1 - age / RIPPLE_LIFE));
          }
          scale += wave * 0.5;

          // Empty days breathe with a slow two-layer wave; filled days hold.
          ctx.globalAlpha =
            level === 0
              ? 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(cx * 0.03 + time * 0.6) * Math.cos(cy * 0.05 - time * 0.4))
              : 1;
          const size = Math.min(cell + gap * 1.6, cell * scale);
          ctx.fillStyle = palette[level];
          ctx.beginPath();
          ctx.roundRect(cx - size / 2, cy - size / 2, size, size, radius);
          ctx.fill();

          if (wave > 0.25 || i === hovered) {
            ctx.globalAlpha = i === hovered ? 1 : Math.min(1, wave);
            ctx.lineWidth = 1.25;
            ctx.strokeStyle = accent;
            ctx.beginPath();
            ctx.roundRect(cx - size / 2 - 1.5, cy - size / 2 - 1.5, size + 3, size + 3, radius + 1);
            ctx.stroke();
          }
        }
      }

      // Mark the moving lens with quiet instrument rings. The staggered
      // radii keep a focal point visible even over empty weeks.
      const pulse = reduced.matches ? 0 : (Math.sin(time * 1.25) + 1) * 0.5;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 13 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.11;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 23 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.moveTo(pointer.x - 19, pointer.y);
      ctx.lineTo(pointer.x - 10, pointer.y);
      ctx.moveTo(pointer.x + 10, pointer.y);
      ctx.lineTo(pointer.x + 19, pointer.y);
      ctx.moveTo(pointer.x, pointer.y - 19);
      ctx.lineTo(pointer.x, pointer.y - 10);
      ctx.moveTo(pointer.x, pointer.y + 10);
      ctx.lineTo(pointer.x, pointer.y + 19);
      ctx.stroke();
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function step() {
      time += 0.016;
      const target = pointer.active ? { x: pointer.tx, y: pointer.ty } : wanderPoint();
      if (pointer.x < -9000) {
        pointer.x = target.x;
        pointer.y = target.y;
      }
      const follow = pointer.active ? 0.2 : 0.03;
      pointer.x += (target.x - pointer.x) * follow;
      pointer.y += (target.y - pointer.y) * follow;
      while (ripples.length && time - ripples[0].born > RIPPLE_LIFE) ripples.shift();
    }

    function tick() {
      step();
      render();
      if (visible && !reduced.matches) raf = requestAnimationFrame(tick);
      else raf = 0;
    }

    function kick() {
      if (!raf && visible && !reduced.matches) raf = requestAnimationFrame(tick);
    }

    function localPoint(e: PointerEvent) {
      const rect = cv.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      const p = localPoint(e);
      pointer.tx = p.x;
      pointer.ty = p.y;
      pointer.active = true;
      report();
      if (reduced.matches) {
        pointer.x = p.x;
        pointer.y = p.y;
        render();
      } else {
        kick();
      }
    }

    function onPointerOut(e: PointerEvent) {
      // pointerout bubbles between elements; a null relatedTarget means the
      // pointer actually left the window.
      if (e.relatedTarget !== null) return;
      pointer.active = false;
      report();
      if (reduced.matches) render();
    }

    function onPointerDown(e: PointerEvent) {
      const p = localPoint(e);
      if (e.pointerType === "touch") {
        // Touch has no hover: a tap both reads out the day and ripples.
        pointer.tx = p.x;
        pointer.ty = p.y;
        pointer.active = true;
        report();
        pointer.active = false;
      }
      if (reduced.matches) {
        render();
        return;
      }
      ripples.push({ x: p.x, y: p.y, born: time });
      if (ripples.length > 4) ripples.shift();
      kick();
    }

    readTheme();
    resize();
    if (reduced.matches) {
      const w = wanderPoint();
      pointer.x = w.x;
      pointer.y = w.y;
    } else {
      step();
    }
    render();

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) kick();
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      readTheme();
      render();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resizeObserver = new ResizeObserver(() => {
      resize();
      render();
    });
    resizeObserver.observe(canvas);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    cv.addEventListener("pointerdown", onPointerDown, { passive: true });
    const onReducedChange = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      render();
      kick();
    };
    reduced.addEventListener("change", onReducedChange);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      themeObserver.disconnect();
      resizeObserver.disconnect();
      reduced.removeEventListener("change", onReducedChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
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
