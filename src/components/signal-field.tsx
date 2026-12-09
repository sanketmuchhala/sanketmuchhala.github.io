"use client";

import { useEffect, useRef } from "react";

/**
 * Signature header graphic: an architectural dot-matrix lattice where
 * layered sine fields slowly shift each dot's energy and the pointer
 * injects energy locally. Dots above a threshold link to their right and
 * bottom neighbors with hairlines, so the surface reads as a calm
 * signal topography that wakes up around the cursor.
 *
 * - Dots near the pointer lean away from it, like a lens.
 * - A click or tap sends a ripple across the lattice (touch screens get
 *   their only interaction this way).
 * - With no pointer, a faint hotspot wanders on its own, so the field is
 *   never flat.
 * - `onReadout` reports the lattice cell under the pointer, so a caption
 *   can show it without re-rendering React each frame.
 *
 * Colors come from the theme's canvas tokens and are re-read when
 * data-theme flips. The loop pauses off-screen; prefers-reduced-motion
 * renders static frames that still follow the pointer.
 */
export function SignalField({
  className = "",
  onReadout,
}: {
  className?: string;
  onReadout?: (cell: { col: number; row: number } | null) => void;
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
    // Non-null aliases: closures below keep the narrowed type.
    const cv: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const colors = { dot: "", stroke: "", strong: "", glow: "" };

    const GAP = 26;
    const PAD = 6;
    const RADIUS = 170;
    const LENS = 7;
    const RIPPLE_SPEED = 420;
    const RIPPLE_LIFE = 1.7;
    const LINK = 0.78;
    const RIDGE = 1.18;

    let raf = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    let time = Math.random() * 400;
    const wanderSeed = Math.random() * 100;

    // `active` means a real pointer is over the window; otherwise the
    // hotspot eases toward a slow wandering path.
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, pull: 0, active: false };
    const ripples: { x: number; y: number; born: number }[] = [];
    let lastCell = "";

    function readTheme() {
      const cs = getComputedStyle(document.documentElement);
      colors.dot = cs.getPropertyValue("--canvas-dot").trim();
      colors.stroke = cs.getPropertyValue("--canvas-stroke").trim();
      colors.strong = cs.getPropertyValue("--canvas-stroke-strong").trim();
      colors.glow = cs.getPropertyValue("--canvas-glow").trim();
    }

    let cols = 0;
    let rows = 0;
    let ox = 0;
    let oy = 0;
    // Rest positions, per-frame positions, energy, and edge fade per dot.
    let baseX = new Float32Array(0);
    let baseY = new Float32Array(0);
    let px = new Float32Array(0);
    let py = new Float32Array(0);
    let energy = new Float32Array(0);
    let ring = new Float32Array(0);
    let fade = new Float32Array(0);

    function resize() {
      const rect = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      cv.width = Math.max(1, Math.round(width * dpr));
      cv.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Center the lattice and keep every dot fully inside the canvas.
      cols = Math.max(1, Math.floor((width - PAD * 2) / GAP) + 1);
      rows = Math.max(1, Math.floor((height - PAD * 2) / GAP) + 1);
      ox = (width - (cols - 1) * GAP) / 2;
      oy = (height - (rows - 1) * GAP) / 2;

      const n = cols * rows;
      baseX = new Float32Array(n);
      baseY = new Float32Array(n);
      px = new Float32Array(n);
      py = new Float32Array(n);
      energy = new Float32Array(n);
      ring = new Float32Array(n);
      fade = new Float32Array(n);
      const reachX = Math.max(1, Math.min(3, Math.floor(cols / 6)));
      const reachY = 1.5;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          baseX[i] = ox + c * GAP;
          baseY[i] = oy + r * GAP;
          // Soften the outer columns and rows so the field melts into the page.
          const t = Math.min(
            1,
            Math.min(c, cols - 1 - c) / reachX,
            Math.min(r, rows - 1 - r) / reachY,
          );
          fade[i] = 0.25 + 0.75 * t * t * (3 - 2 * t);
        }
      }
    }

    /** Base energy: two drifting sine layers, kept in a stable 0..1 band. */
    function fieldEnergy(x: number, y: number) {
      const a = Math.sin(x * 0.021 + time * 0.55) * Math.cos(y * 0.024 - time * 0.38);
      const b = Math.sin((x + y) * 0.011 + time * 0.21);
      return 0.5 + a * 0.32 + b * 0.18;
    }

    function wanderPoint() {
      const t = time * 0.18 + wanderSeed;
      return {
        x: width * (0.5 + 0.38 * Math.sin(t * 0.9) * Math.cos(t * 0.31)),
        y: height * (0.5 + 0.34 * Math.sin(t * 0.67 + 1.3)),
      };
    }

    function reportCell() {
      const cb = readoutRef.current;
      if (!cb) return;
      const inside =
        pointer.active &&
        pointer.tx >= 0 &&
        pointer.ty >= 0 &&
        pointer.tx <= width &&
        pointer.ty <= height;
      const col = Math.round((pointer.tx - ox) / GAP);
      const row = Math.round((pointer.ty - oy) / GAP);
      const key = inside ? `${col}:${row}` : "";
      if (key === lastCell) return;
      lastCell = key;
      cb(
        inside
          ? { col: Math.min(cols - 1, Math.max(0, col)), row: Math.min(rows - 1, Math.max(0, row)) }
          : null,
      );
    }

    function segment(i: number, j: number) {
      ctx.beginPath();
      ctx.moveTo(px[i], py[i]);
      ctx.lineTo(px[j], py[j]);
      ctx.stroke();
    }

    function render() {
      ctx.clearRect(0, 0, width, height);
      const pull = 0.85 + pointer.pull * 0.55;
      const strength = pointer.active ? 1 : 0.62;

      for (let i = 0; i < energy.length; i++) {
        const bx = baseX[i];
        const by = baseY[i];
        let e = fieldEnergy(bx, by);
        let dx = 0;
        let dy = 0;
        let wave = 0;

        const vx = bx - pointer.x;
        const vy = by - pointer.y;
        const dist = Math.hypot(vx, vy);
        if (dist < RADIUS) {
          const fall = 1 - dist / RADIUS;
          e += fall * fall * pull * strength;
          // Lean away from the pointer, strongest mid-radius, zero at center.
          const push = Math.sin(fall * Math.PI) * LENS * strength;
          if (dist > 0.01) {
            dx += (vx / dist) * push;
            dy += (vy / dist) * push;
          }
        }

        for (const rp of ripples) {
          const age = time - rp.born;
          const front = age * RIPPLE_SPEED;
          const rd = Math.hypot(bx - rp.x, by - rp.y);
          const band = Math.exp(-((rd - front) ** 2) / 1300);
          const life = 1 - age / RIPPLE_LIFE;
          if (band > 0.01 && life > 0) {
            e += band * life * 1.1;
            wave = Math.max(wave, band * life);
            if (rd > 0.01) {
              dx += ((bx - rp.x) / rd) * band * life * 4;
              dy += ((by - rp.y) / rd) * band * life * 4;
            }
          }
        }

        energy[i] = e;
        ring[i] = wave;
        px[i] = bx + dx;
        py[i] = by + dy;
      }

      // Hairlines first, under the dots.
      ctx.lineWidth = 1;
      ctx.strokeStyle = colors.stroke;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const e = energy[i];
          if (e < LINK) continue;
          ctx.globalAlpha = Math.min(1, (e - LINK) / 0.45) * fade[i];
          if (c + 1 < cols && energy[i + 1] >= LINK) segment(i, i + 1);
          if (r + 1 < rows && energy[i + cols] >= LINK) segment(i, i + cols);
        }
      }

      // Dots: quiet lattice in --canvas-dot, hot dots in the glow color.
      for (let i = 0; i < energy.length; i++) {
        const e = energy[i];
        // A passing ripple lights its dots on its own, so the ring reads
        // as a clean circle rather than only where the field is already high.
        const w = ring[i];
        const size = 1.1 + Math.min(e, 1.25) * 1.15 + w * 1.1;
        ctx.globalAlpha = Math.min(1, 0.35 + e * 0.6 + w * 0.4) * fade[i];
        ctx.fillStyle = e > 1.12 || w > 0.3 ? colors.glow : colors.dot;
        ctx.beginPath();
        ctx.arc(px[i], py[i], size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mark the moving signal source with quiet instrument rings. The
      // staggered radii keep a focal point visible even when the lattice
      // itself is between brighter waves.
      const pulse = reduced.matches ? 0 : (Math.sin(time * 1.25) + 1) * 0.5;
      ctx.strokeStyle = colors.glow;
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
      ctx.fillStyle = colors.glow;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // A few strong ridge lines where energy peaks.
      ctx.strokeStyle = colors.strong;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (energy[i] < RIDGE) continue;
          ctx.globalAlpha = fade[i];
          if (c + 1 < cols && energy[i + 1] >= RIDGE) segment(i, i + 1);
          if (r + 1 < rows && energy[i + cols] >= RIDGE) segment(i, i + cols);
        }
      }
      ctx.globalAlpha = 1;
    }

    function step() {
      time += 0.016;
      const target = pointer.active ? { x: pointer.tx, y: pointer.ty } : wanderPoint();
      // Jump straight onto the wander path the first time, instead of
      // sweeping in from off-screen.
      if (pointer.x < -9000) {
        pointer.x = target.x;
        pointer.y = target.y;
      }
      const follow = pointer.active ? 0.14 : 0.03;
      pointer.x += (target.x - pointer.x) * follow;
      pointer.y += (target.y - pointer.y) * follow;
      pointer.pull += ((pointer.active ? 1 : 0) - pointer.pull) * 0.06;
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
      reportCell();
      if (reduced.matches) {
        pointer.x = p.x;
        pointer.y = p.y;
        pointer.pull = 1;
        render();
      } else {
        kick();
      }
    }

    function onPointerOut(e: PointerEvent) {
      // pointerout bubbles between elements; only a null relatedTarget
      // means the pointer actually left the window.
      if (e.relatedTarget !== null) return;
      pointer.active = false;
      reportCell();
      if (reduced.matches) {
        pointer.x = pointer.y = -9999;
        render();
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (reduced.matches) return;
      const p = localPoint(e);
      ripples.push({ x: p.x, y: p.y, born: time });
      if (ripples.length > 4) ripples.shift();
      kick();
    }

    readTheme();
    resize();
    if (reduced.matches) {
      // One still frame with the hotspot parked on the wander path.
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
      aria-label="Interactive dot-matrix field that responds to pointer movement"
      className={`block h-full w-full touch-manipulation ${className}`}
    />
  );
}
