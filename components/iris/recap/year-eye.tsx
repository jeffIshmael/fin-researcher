"use client";

import { useEffect, useRef } from "react";
import { blend, drawScene, loadLogo, sceneOf, type MomentId, type Scene } from "@/lib/iris/recap/eye";
import type { YearReview } from "@/lib/wallet-data/insights";

const MOVE_MS = 1100;

/** The eye behind the story. It stays on screen and rearranges itself whenever the moment changes. */
export function YearEye({ review, moment }: { review: YearReview; moment: MomentId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<Scene | null>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const to = sceneOf(moment, review);
    // The first time, every line grows out of the pupil.
    let from = shown.current;
    if (!from) {
      const lines = to.lines.slice();
      for (let i = 0; i < lines.length; i += 8) lines[i + 2] = lines[i + 1] = 0.3;
      from = { ...to, lines };
    }
    const start = from;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const font = getComputedStyle(document.body).fontFamily;
    let logo: HTMLImageElement | null = null;
    let frame = 0;
    let began: number | null = null;
    let t = still ? 1 : 0;

    const paint = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth: w, clientHeight: h } = el;
      if (el.width !== Math.round(w * scale) || el.height !== Math.round(h * scale)) {
        el.width = Math.round(w * scale);
        el.height = Math.round(h * scale);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      shown.current = blend(start, to, t);
      drawScene(ctx, shown.current, w, h, font, logo);
    };
    const step = (now: number) => {
      began ??= now;
      t = Math.min(1, (now - began) / MOVE_MS);
      paint();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    if (still) paint();
    else frame = requestAnimationFrame(step);

    let gone = false;
    void loadLogo(to.logo).then((img) => {
      logo = img;
      if (!gone && img && t >= 1) paint();
    });
    const resize = new ResizeObserver(() => t >= 1 && paint());
    resize.observe(el);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [review, moment]);

  return <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
