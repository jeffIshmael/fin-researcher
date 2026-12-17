import type { CSSProperties } from "react";

/**
 * Iris's eye. One character, seven moods:
 * static     still, for small marks
 * idle       awake: blinks now and then
 * listening  pupil opens and looks down at what is being typed
 * thinking   scans side to side while the pupil breathes
 * happy      lids soften into a smile
 * wake       opens from closed
 * sorry      lids half down, looking at the words below
 *
 * A parent can steer the gaze by setting --gx / --gy (about -8 to 8).
 */
export type IrisGlyphState = "static" | "idle" | "listening" | "thinking" | "happy" | "wake" | "sorry";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Uneven strokes, like real iris fibres. Seeded, so server and client draw the same eye. */
function buildFibres(count: number, strokeScale: number) {
  return Array.from({ length: count }, (_, i) => {
    const seed = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
    const seed2 = Math.abs(Math.sin((i + 1) * 78.233) * 12543.123) % 1;
    const a = (i / count) * Math.PI * 2 + (seed - 0.5) * 0.07;
    const inner = 24 + seed * 5;
    const outer = 35 + seed2 * 8;
    return {
      x1: r1(50 + Math.cos(a) * inner),
      y1: r1(50 + Math.sin(a) * inner),
      x2: r1(50 + Math.cos(a) * outer),
      y2: r1(50 + Math.sin(a) * outer),
      w: r1((1.2 + seed2 * 1.3) * strokeScale),
    };
  });
}

const FINE = buildFibres(46, 1);
const COARSE = buildFibres(16, 2.2);

export function IrisGlyph({
  size = 28,
  state = "static",
  className = "",
  ariaLabel,
}: {
  /** In pixels, or any CSS length. */
  size?: number | string;
  state?: IrisGlyphState;
  className?: string;
  ariaLabel?: string;
}) {
  const style = { "--iris-size": typeof size === "number" ? `${size}px` : size } as CSSProperties;
  const decorative = !ariaLabel && state !== "thinking";
  const small = typeof size === "number" && size < 48;
  const fibres = small ? COARSE : FINE;

  return (
    <svg
      className={`iris iris--${state} ${className}`}
      style={style}
      viewBox="0 0 100 100"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (ariaLabel ?? "Iris is thinking")}
      aria-hidden={decorative ? true : undefined}
    >
      <circle cx="50" cy="50" r="48" fill="var(--accent)" />
      <circle cx="50" cy="50" r="46" fill="none" stroke="var(--accent-2)" strokeWidth="4" />
      <g className="iris-fibres" stroke="var(--iris-fibre)" strokeLinecap="round">
        {fibres.map((f, i) => (
          <line key={i} x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} strokeWidth={f.w} />
        ))}
      </g>
      <g className="iris-gaze">
        <circle className="iris-pupil" cx="50" cy="50" r="19" fill="var(--iris-pupil)" />
        <circle cx="42.5" cy="42" r={small ? 5 : 4} fill="var(--iris-light)" />
      </g>
    </svg>
  );
}
