// The picture behind the whole recap: one eye with a line for every day of the year.
// Each moment of the story is a "scene": where every line goes and where the camera stands. The same code draws the
// live story and the pictures people share, so both always match.
import type { YearReview } from "@/lib/wallet-data/insights";
import { tokenColor, tokenLogo } from "@/lib/iris/tokens";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

export interface Label {
  text: string;
  /** From the middle of the eye, where 1 is its radius. */
  x: number;
  y: number;
  size: number;
  color: string;
}

export interface Scene {
  /** Two lines for each day: most moments use one, money in and out uses both. Angle, start, end, width, red, green, blue, alpha. */
  lines: Float32Array;
  /** Middle (share of width, share of height) and radius (share of width). */
  camera: [number, number, number];
  /** The coloured middle and the pupil in it, as shares of the radius. */
  disc: [number, Rgb];
  pupil: [number, Rgb];
  labels: Label[];
  logo: string | null;
}

const FIELDS = 8;
const TURN = Math.PI * 2;
const LAVENDER = "#D6C2F5";

/** Where the story's colours come from. Each moment has its own, so no two screens feel the same. */
export const LOOK = {
  open: { bg: "#101010", ink: "#FFFFFF" },
  flow: { bg: "#101010", ink: "#FFFFFF" },
  day: { bg: "#F9A765", ink: "#2A1200" },
  month: { bg: "#D6C2F5", ink: "#1E1147" },
  token: { bg: "#17131F", ink: "#FFFFFF" },
  weekday: { bg: "#3A2478", ink: "#FFFFFF" },
  person: { bg: "#F5AFC9", ink: "#3D0D22" },
  fees: { bg: "#F2E08A", ink: "#2B2405" },
  pattern: { bg: "#0E2A20", ink: "#FFFFFF" },
  end: { bg: "#101010", ink: "#FFFFFF" },
} as const;
export type MomentId = keyof typeof LOOK;

interface Line {
  angle: number;
  from: number;
  to: number;
  width: number;
  color: Rgb;
  alpha: number;
}

export function sceneOf(id: MomentId, y: YearReview): Scene {
  const n = y.days.length;
  const look = LOOK[id];
  const ink = rgb(look.ink);
  const size = y.days.map(([a, b]) => a + b);
  const top = Math.max(...size, 0.01);
  /** Square roots, so one very large day does not hide all the others. */
  const level = (usd: number, max = top) => Math.sqrt(usd / max);
  const angleOf = (d: number) => ((d + 0.5) / n) * TURN - TURN / 4;

  const lines = new Float32Array(n * 2 * FIELDS);
  const put = (slot: number, l: Line) => lines.set([l.angle, l.from, l.to, l.width, ...l.color, l.alpha], slot * FIELDS);
  const each = (make: (d: number) => Line, second?: (d: number) => Line) => {
    for (let d = 0; d < n; d++) {
      const a = make(d);
      put(d, a);
      put(n + d, second ? second(d) : { ...a, alpha: 0 });
    }
  };
  const scene = (o: Partial<Omit<Scene, "lines">>): Scene => ({ lines, camera: [0.5, 0.34, 0.4], disc: [0, rgb(LAVENDER)], pupil: [0, rgb("#101010")], labels: [], logo: null, ...o });

  switch (id) {
    case "open":
      each((d) =>
        size[d] > 0
          ? { angle: angleOf(d), from: 0.52, to: 0.68 + 0.32 * level(size[d]), width: 0.014, color: rgb(LAVENDER), alpha: 1 }
          : { angle: angleOf(d), from: 0.56, to: 0.64, width: 0.008, color: rgb("#8F74C4"), alpha: 0.5 },
      );
      return scene({ disc: [0.46, rgb(LAVENDER)], pupil: [0.24, rgb("#101010")] });

    case "flow": {
      // Money in points at the pupil, money out points away from it.
      const most = Math.max(...y.days.map(([a, b]) => Math.max(a, b)), 0.01);
      each(
        (d) => ({ angle: angleOf(d), from: 0.7, to: 0.7 - (y.days[d][0] > 0 ? 0.08 + 0.26 * level(y.days[d][0], most) : 0.015), width: y.days[d][0] > 0 ? 0.016 : 0.008, color: rgb("#4ADE80"), alpha: y.days[d][0] > 0 ? 1 : 0.35 }),
        (d) => ({ angle: angleOf(d), from: 0.74, to: 0.74 + (y.days[d][1] > 0 ? 0.08 + 0.26 * level(y.days[d][1], most) : 0.015), width: y.days[d][1] > 0 ? 0.016 : 0.008, color: rgb("#FB923C"), alpha: y.days[d][1] > 0 ? 1 : 0.35 }),
      );
      return scene({ disc: [0.2, rgb(LAVENDER)], pupil: [0.1, rgb("#101010")] });
    }

    case "day": {
      const day = y.biggestDay?.day ?? 0;
      const turn = -angleOf(day);
      each((d) =>
        d === day
          ? { angle: 0, from: 0.5, to: 1.42, width: 0.04, color: ink, alpha: 1 }
          : { angle: angleOf(d) + turn, from: 0.54, to: 0.62 + 0.3 * level(size[d]), width: 0.011, color: ink, alpha: size[d] > 0 ? 0.42 : 0.16 },
      );
      return scene({ camera: [0.06, 0.34, 0.62], disc: [0.44, ink], pupil: [0.22, rgb(look.bg)] });
    }

    case "month": {
      // The month opens up like a fan at the bottom, and the rest of the year makes room for it.
      const month = busiestMonth(y) ?? 0;
      const start = Math.round((Date.UTC(y.year, month, 1) - Date.UTC(y.year, 0, 1)) / 86_400_000);
      const length = new Date(Date.UTC(y.year, month + 1, 0)).getUTCDate();
      const fan = TURN * 0.26;
      const most = Math.max(...size.slice(start, start + length), 0.01);
      each((d) => {
        const inside = d >= start && d < start + length;
        // Downwards is a quarter turn. The fan runs right to left, as the ring does at the bottom.
        if (inside) {
          const angle = TURN / 4 - fan / 2 + ((d - start + 0.5) / length) * fan;
          return { angle, from: 0.5, to: size[d] > 0 ? 0.66 + 0.36 * level(size[d], most) : 0.56, width: size[d] > 0 ? 0.03 : 0.012, color: rgb("#46308A"), alpha: size[d] > 0 ? 1 : 0.5 };
        }
        const rest = (d - start - length + n) % n;
        return { angle: TURN / 4 + fan / 2 + 0.06 + ((rest + 0.5) / (n - length)) * (TURN - fan - 0.12), from: 0.54, to: 0.62 + 0.2 * level(size[d]), width: 0.009, color: ink, alpha: size[d] > 0 ? 0.35 : 0.14 };
      });
      return scene({ camera: [0.5, 0.235, 0.6], disc: [0.4, ink], pupil: [0.2, rgb(look.bg)] });
    }

    case "token": {
      const ends = y.tokens.map((_, i) => y.tokens.slice(0, i + 1).reduce((s, t) => s + t.share, 0));
      each((d) => {
        const k = Math.max(0, ends.findIndex((e) => (d + 0.5) / n < e + 1e-9));
        return { angle: angleOf(d), from: 0.52, to: (k === 0 ? 0.94 : 0.8) + (d % 3) * 0.03, width: 0.013, color: rgb(tokenColor(y.tokens[k]?.token ?? "")), alpha: k === 0 ? 1 : 0.7 };
      });
      return scene({ logo: tokenLogo(y.tokens[0]?.token ?? "") });
    }

    case "weekday": {
      // The year folds into seven petals, Monday first. A longer petal is a busier day.
      const first = new Date(Date.UTC(y.year, 0, 1)).getUTCDay();
      const most = Math.max(...y.weekdays, 1);
      const seen = Array<number>(7).fill(0);
      each((d) => {
        const w = (first + d) % 7;
        const place = (w + 6) % 7;
        const i = seen[w]++;
        const best = w === y.busiestWeekday;
        return {
          angle: (place / 7) * TURN - TURN / 4 + ((i + 0.5) / 53 - 0.5) * (TURN / 7) * 0.8,
          from: 0.4,
          to: 0.46 + 0.46 * (y.weekdays[w] / most) * (y.days[d][2] > 0 ? 1 : 0.93),
          width: 0.012,
          color: rgb(best ? "#F5AFC9" : "#B9A3EE"),
          alpha: y.days[d][2] > 0 ? 1 : best ? 0.55 : 0.28,
        };
      });
      return scene({
        camera: [0.5, 0.35, 0.39],
        disc: [0.34, rgb(LAVENDER)],
        pupil: [0.18, rgb("#101010")],
        labels: ["M", "T", "W", "T", "F", "S", "S"].map((text, i) => {
          const a = (i / 7) * TURN - TURN / 4;
          return { text, x: Math.cos(a) * 1.08, y: Math.sin(a) * 1.08, size: 0.12, color: (i + 1) % 7 === y.busiestWeekday ? "#F5AFC9" : "#B9A3EE" };
        }),
      });
    }

    case "person": {
      const lit = new Set(y.topDays);
      each((d) =>
        lit.has(d)
          ? { angle: angleOf(d), from: 0.5, to: 1, width: 0.024, color: rgb("#8C1C4B"), alpha: 1 }
          : { angle: angleOf(d), from: 0.6, to: 0.65, width: 0.008, color: ink, alpha: 0.3 },
      );
      return scene({ disc: [0.4, ink], pupil: [0.2, rgb(look.bg)] });
    }

    case "fees":
      // Nearly nothing: every line shrinks to a speck.
      each((d) => ({ angle: angleOf(d), from: 0.86, to: 0.88 + (d % 5 === 0 ? 0.05 : 0), width: 0.012, color: ink, alpha: d % 5 === 0 ? 0.9 : 0.35 }));
      return scene({ camera: [0.5, 0.66, 0.36], disc: [0.3, ink], pupil: [0.15, rgb(look.bg)] });

    case "pattern": {
      const lit = new Set(y.pattern?.days ?? []);
      each((d) =>
        lit.has(d)
          ? { angle: angleOf(d), from: 0.5, to: 0.98, width: 0.02, color: rgb("#93E3B0"), alpha: 1 }
          : { angle: angleOf(d), from: 0.56, to: 0.6 + 0.16 * level(size[d]), width: 0.008, color: rgb("#93E3B0"), alpha: size[d] > 0 ? 0.4 : 0.2 },
      );
      return scene({ disc: [0.44, rgb(LAVENDER)], pupil: [0.26, rgb("#101010")] });
    }

    case "end":
      each((d) => ({ angle: angleOf(d), from: 0.5, to: 0.7, width: 0.01, color: rgb(LAVENDER), alpha: 0 }));
      return scene({ camera: [0.5, -0.2, 0.2] });
  }
}

/** By number of payments. When two months tie, the one that moved more money. */
export function busiestMonth(y: YearReview): number | null {
  const most = Math.max(...y.monthPayments);
  if (most === 0) return null;
  const worth = (m: number) => y.months[m].in + y.months[m].out;
  return y.monthPayments.flatMap((c, m) => (c === most ? [m] : [])).sort((a, b) => worth(b) - worth(a))[0];
}

const ease = (t: number) => 1 - (1 - t) ** 3;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixColor = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => Math.round(mix(v, b[i], t))) as Rgb;
const css = (c: Rgb) => `rgb(${c.join(" ")})`;

/** A picture between two scenes. `t` runs from 0 to 1; the lines leave one after another, January first. */
export function blend(a: Scene, b: Scene, t: number): Scene {
  if (t >= 1) return b;
  const lines = new Float32Array(b.lines.length);
  const n = lines.length / FIELDS / 2;
  for (let i = 0; i < lines.length; i += FIELDS) {
    const day = (i / FIELDS) % n;
    const k = ease(clamp(t * 1.5 - (day / n) * 0.5));
    for (let f = 0; f < FIELDS; f++) lines[i + f] = mix(a.lines[i + f], b.lines[i + f], k);
  }
  const k = ease(t);
  return {
    lines,
    camera: b.camera.map((v, i) => mix(a.camera[i], v, k)) as Scene["camera"],
    disc: [mix(a.disc[0], b.disc[0], k), mixColor(a.disc[1], b.disc[1], k)],
    pupil: [mix(a.pupil[0], b.pupil[0], k), mixColor(a.pupil[1], b.pupil[1], k)],
    labels: t > 0.7 ? b.labels : [],
    logo: t > 0.55 ? b.logo : null,
  };
}

export function drawScene(ctx: CanvasRenderingContext2D, s: Scene, w: number, h: number, font: string, logo?: CanvasImageSource | null): void {
  const [cx, cy, r] = [s.camera[0] * w, s.camera[1] * h, s.camera[2] * w];
  ctx.lineCap = "round";
  for (let i = 0; i < s.lines.length; i += FIELDS) {
    const alpha = s.lines[i + 7];
    if (alpha < 0.02) continue;
    const c = Math.cos(s.lines[i]);
    const d = Math.sin(s.lines[i]);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = `rgb(${s.lines[i + 4] | 0} ${s.lines[i + 5] | 0} ${s.lines[i + 6] | 0})`;
    ctx.lineWidth = Math.max(0.7, s.lines[i + 3] * r);
    ctx.beginPath();
    ctx.moveTo(cx + c * s.lines[i + 1] * r, cy + d * s.lines[i + 1] * r);
    ctx.lineTo(cx + c * s.lines[i + 2] * r, cy + d * s.lines[i + 2] * r);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const dot = (x: number, y: number, radius: number, color: string) => {
    if (radius < 0.5) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TURN);
    ctx.fill();
  };
  dot(cx, cy, s.disc[0] * r, css(s.disc[1]));
  dot(cx, cy, s.pupil[0] * r, css(s.pupil[1]));
  dot(cx - s.pupil[0] * r * 0.38, cy - s.pupil[0] * r * 0.4, s.pupil[0] * r * 0.22, "#FFFFFF");
  if (logo && s.logo) ctx.drawImage(logo, cx - 0.3 * r, cy - 0.3 * r, 0.6 * r, 0.6 * r);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const l of s.labels) {
    ctx.fillStyle = l.color;
    ctx.font = `700 ${l.size * r}px ${font}`;
    ctx.fillText(l.text, cx + l.x * r, cy + l.y * r);
  }
}

const logos = new Map<string, Promise<HTMLImageElement | null>>();
export function loadLogo(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  let found = logos.get(src);
  if (!found) {
    found = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    logos.set(src, found);
  }
  return found;
}
