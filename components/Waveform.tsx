"use client";

import { useEffect, useRef } from "react";

type Peak = { index: number; label: string };

export default function Waveform({ counts, peaks }: { counts: number[]; peaks: Peak[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    function draw() {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const n = counts.length;
      if (!n) return;
      const max = Math.max(...counts, 1);
      const mid = h * 0.5;
      const gap = w / n;
      const bar = Math.max(1, gap * 0.62);

      ctx.fillStyle = "#e7e7ea";
      ctx.fillRect(0, mid - 0.5, w, 1);

      for (let i = 0; i < n; i++) {
        const v = counts[i];
        const amp = v === 0 ? 1.1 : (v / max) * (h * 0.45);
        const x = i * gap + (gap - bar) / 2;
        const ratio = v / max;
        ctx.fillStyle =
          v === 0 ? "#e2e2e6" : ratio > 0.55 ? "#0355fd" : ratio > 0.2 ? "#5b8cff" : "#a8c2ff";
        ctx.fillRect(x, mid - amp, bar, amp * 2);
      }

      ctx.font = '600 11px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = "alphabetic";
      // Two peaks can sit days apart. Keep a label off any label already drawn
      // by lifting it a line at a time.
      const placed: { left: number; right: number; y: number }[] = [];
      for (const p of peaks) {
        if (p.index < 0 || p.index >= n) continue;
        const x = p.index * gap + gap / 2;
        const width = ctx.measureText(p.label).width;
        const left = Math.min(Math.max(x - width / 2, 2), Math.max(w - width - 2, 2));
        const right = left + width;
        let y = Math.max(mid - (counts[p.index] / max) * (h * 0.45) - 9, 11);
        while (placed.some((q) => left < q.right + 8 && right + 8 > q.left && Math.abs(y - q.y) < 11)) {
          y -= 12;
          if (y < 11) { y = 11; break; }
        }
        placed.push({ left, right, y });
        ctx.fillStyle = "#0a0a0a";
        ctx.fillText(p.label, left, y);
        ctx.fillStyle = "#0355fd";
        ctx.fillRect(x - 0.5, y + 3, 1, 5);
      }
    }

    draw();
    let timer: number | undefined;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 120);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [counts, peaks]);

  return <canvas ref={ref} aria-hidden="true" />;
}
