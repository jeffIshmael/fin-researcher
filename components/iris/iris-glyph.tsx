import type { CSSProperties } from "react";

export type IrisGlyphState = "static" | "thinking" | "wake";

export function IrisGlyph({
  size = 28,
  state = "static",
  surface = "bg",
  className = "",
  ariaLabel,
}: {
  size?: number;
  state?: IrisGlyphState;
  surface?: "bg" | "surface";
  className?: string;
  ariaLabel?: string;
}) {
  const stateClass = state === "thinking" ? "iris--thinking" : state === "wake" ? "iris--wake" : "";
  const style = {
    "--iris-size": `${size}px`,
    "--pupil": surface === "surface" ? "var(--surface)" : "var(--bg)",
  } as CSSProperties;

  const isDecorative = state === "static" && !ariaLabel;

  return (
    <svg
      className={`iris ${stateClass} ${className}`}
      style={style}
      viewBox="0 0 100 100"
      role={isDecorative ? undefined : "img"}
      aria-label={isDecorative ? undefined : ariaLabel ?? (state === "thinking" ? "Iris is thinking" : "Iris")}
      aria-hidden={isDecorative ? true : undefined}
    >
      <circle cx="50" cy="50" r="46" fill="var(--accent)" />
      {/* fibers: 24 radial ticks between r=22 and r=44 */}
      <circle
        cx="50"
        cy="50"
        r="33"
        fill="none"
        stroke="var(--accent-2)"
        strokeWidth="22"
        strokeDasharray="3.2 5.44"
      />
      <circle className="iris-pupil" cx="50" cy="50" r="18" fill="var(--pupil, #101010)" />
    </svg>
  );
}

