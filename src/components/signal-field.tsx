"use client";

import { useEffect, useRef } from "react";

/**
 * Signature header graphic: an architectural dot-matrix lattice where
 * layered sine fields slowly shift each dot's energy and the pointer
 * injects energy locally. Dots above a threshold link to their right and
 * bottom neighbors with hairlines, so the surface reads as a calm
 * signal topography that wakes up around the cursor.
 *
 * Colors are read from the theme's canvas tokens, so both modes stay
 * crisp; a MutationObserver re-reads them when data-theme flips. The
 * loop pauses off-screen and honors prefers-reduced-motion by rendering
 * a single static frame (still reactive to pointer moves).
 */
export function SignalField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    let raf = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    let time = Math.random() * 400;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, pull: 0 };

    function readTheme() {
      const cs = getComputedStyle(document.documentElement);
      colors.dot = cs.getPropertyValue("--canvas-dot").trim();
      colors.stroke = cs.getPropertyValue("--canvas-stroke").trim();
      colors.strong = cs.getPropertyValue("--canvas-stroke-strong").trim();
      colors.glow = cs.getPropertyValue("--canvas-glow").trim();
    }

    type Dot = { x: number; y: number };
    let dots: Dot[] = [];
    let cols = 0;
    let rows = 0;
    const GAP = 26;

    function resize() {
      const rect = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      cv.width = Math.max(1, Math.round(width * dpr));
      cv.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / GAP) + 1;
      rows = Math.ceil(height / GAP) + 1;
      dots = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dots.push({ x: c * GAP, y: r * GAP });
        }
      }
    }

    /** Base energy: two drifting sine layers, kept in a stable 0..1 band. */
    function fieldEnergy(x: number, y: number) {
      const a = Math.sin(x * 0.021 + time * 0.55) * Math.cos(y * 0.024 - time * 0.38);
      const b = Math.sin((x + y) * 0.011 + time * 0.21);
      return 0.5 + a * 0.32 + b * 0.18;
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      const RADIUS = 170;
      const energies = new Float32Array(dots.length);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let e = fieldEnergy(d.x, d.y);
        const dx = d.x - pointer.x;
        const dy = d.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < RADIUS) {
          const fall = 1 - dist / RADIUS;
          e += fall * fall * (0.85 + pointer.pull * 0.55);
        }
        energies[i] = e;
      }

      // Hairlines first, under the dots.
      ctx.lineWidth = 1;
      const threshold = 0.78;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const e = energies[i];
          if (e < threshold) continue;
          const d = dots[i];
          const alpha = Math.min(1, (e - threshold) / 0.45);
          ctx.strokeStyle = colors.stroke;
          ctx.globalAlpha = alpha;
          if (c + 1 < cols) {
            const rn = energies[i + 1];
            if (rn >= threshold) {
              ctx.beginPath();
              ctx.moveTo(d.x, d.y);
              ctx.lineTo(dots[i + 1].x, dots[i + 1].y);
              ctx.stroke();
            }
          }
          if (r + 1 < rows) {
            const dn = energies[i + cols];
            if (dn >= threshold) {
              ctx.beginPath();
              ctx.moveTo(d.x, d.y);
              ctx.lineTo(dots[i + cols].x, dots[i + cols].y);
              ctx.stroke();
            }
          }
        }
      }

      // Dots: quiet lattice in --canvas-dot, pointer-hot dots in the glow color.
      for (let i = 0; i < dots.length; i++) {
        const e = energies[i];
        const d = dots[i];
        const boost = Math.max(0, e - 1);
        const size = 1.1 + Math.min(e, 1.25) * 1.15;
        ctx.globalAlpha = Math.min(1, 0.35 + e * 0.6);
        ctx.fillStyle = boost > 0.12 ? colors.glow : colors.dot;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // A few strong ridge lines where energy peaks.
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.strong;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (energies[i] < 1.18) continue;
          const d = dots[i];
          if (c + 1 < cols && energies[i + 1] >= 1.18) {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(dots[i + 1].x, dots[i + 1].y);
            ctx.stroke();
          }
          if (r + 1 < rows && energies[i + cols] >= 1.18) {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(dots[i + cols].x, dots[i + cols].y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function tick() {
      time += 0.016;
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      pointer.pull += (1 - pointer.pull) * 0.06;
      render();
      if (visible && !reduced.matches) raf = requestAnimationFrame(tick);
      else raf = 0;
    }

    function kick() {
      if (!raf && visible) raf = requestAnimationFrame(tick);
    }

    function onPointerMove(e: PointerEvent) {
      const rect = cv.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (reduced.matches) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
        render();
      } else {
        kick();
      }
    }

    function onPointerLeave() {
      pointer.tx = -9999;
      pointer.ty = -9999;
      pointer.pull = 0;
    }

    readTheme();
    resize();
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
    window.addEventListener("pointerout", onPointerLeave, { passive: true });
    const onReducedChange = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      render();
      kick();
    };
    reduced.addEventListener("change", onReducedChange);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      themeObserver.disconnect();
      resizeObserver.disconnect();
      reduced.removeEventListener("change", onReducedChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Interactive dot-matrix field that responds to pointer movement"
      className={`block h-full w-full ${className}`}
    />
  );
}
