"use client";

import { useEffect, useRef } from "react";

/** The original site's folded triangle motif, confined to the page's lower edge. */
export function FooterRibbons() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let time = 0;
    let previous = 0;
    let dark = false;

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (let ribbon = 0; ribbon < 3; ribbon++) {
        const span = 115 + ribbon * 32;
        const drift = (time * (12 + ribbon * 5)) % (span * 2);
        const points = [];
        for (let index = -3; index < Math.ceil(width / span) + 3; index++) {
          const x = index * span + drift;
          const wave = Math.sin(x * 0.007 + time * 0.22 + ribbon * 2);
          points.push({
            x,
            y: height * (0.7 + ribbon * 0.08) + wave * 35 + (index % 2 === 0 ? -28 : 28),
          });
        }
        for (let index = 0; index < points.length - 2; index++) {
          const a = points[index];
          const b = points[index + 1];
          const c = points[index + 2];
          const hue = 185 + ribbon * 38 + index * 9;
          ctx.fillStyle = `hsla(${hue}, ${dark ? 75 : 65}%, ${dark ? 65 : 52}%, ${dark ? 0.19 : 0.14})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    function tick(now: number) {
      frame = 0;
      if (previous) time += Math.min((now - previous) / 1000, 0.05);
      previous = now;
      draw();
      if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function resume() {
      cancelAnimationFrame(frame);
      previous = 0;
      draw();
      if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function readTheme() {
      dark = document.documentElement.dataset.theme === "dark";
      draw();
    }

    const resizeObserver = new ResizeObserver(resize);
    const themeObserver = new MutationObserver(readTheme);
    resizeObserver.observe(canvas);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("visibilitychange", resume);
    reduced.addEventListener("change", resume);
    readTheme();
    resize();
    resume();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", resume);
      reduced.removeEventListener("change", resume);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-32 w-full [mask-image:linear-gradient(to_bottom,transparent,black_45%)] sm:h-44"
    />
  );
}
