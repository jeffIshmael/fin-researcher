import type { CSSProperties } from "react";

const COLORS = ["var(--accent)", "var(--tint-spending)", "var(--tint-flow)", "var(--tint-recurring)", "var(--tint-fees)", "var(--tint-people)"];

/** One small burst from the middle, then it is gone. Not drawn at all for people who asked for less motion. */
const PIECES = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.12;
  const reach = 74 + ((i * 37) % 62);
  return {
    "--x": `${Math.round(Math.cos(angle) * reach * 1.25)}px`,
    "--y": `${Math.round(Math.sin(angle) * reach * 0.8 - 34)}px`,
    "--turn": `${(i % 2 ? 1 : -1) * (160 + ((i * 53) % 220))}deg`,
    background: COLORS[i % COLORS.length],
    width: i % 4 === 0 ? 7 : 6,
    height: i % 4 === 0 ? 7 : 11,
    borderRadius: i % 4 === 0 ? 99 : 2,
    animationDelay: `${180 + (i % 5) * 28}ms`,
  } as CSSProperties;
});

export function Confetti() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {PIECES.map((style, i) => (
        <span key={i} className="iris-confetti absolute block" style={style} />
      ))}
    </div>
  );
}
