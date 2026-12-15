const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * A finding drawn as an iris: the fibres around the pupil are the chart.
 * Each part fills its share of the ring, clockwise from the top. Anything left over stays dim.
 */
export function IrisChart({
  parts,
  center,
  caption,
  label,
  ticks = 90,
}: {
  parts: { share: number; color: string }[];
  center: string;
  caption?: string;
  label: string;
  ticks?: number;
}) {
  const ends = parts.map((_, i) => parts.slice(0, i + 1).reduce((s, p) => s + p.share, 0));
  const colorAt = (i: number) => {
    const at = (i + 0.5) / ticks;
    const k = ends.findIndex((end) => at < end);
    return k === -1 ? "var(--border)" : parts[k].color;
  };
  return (
    <svg viewBox="0 0 200 200" className="h-full max-h-[232px] w-full max-w-[232px]" role="img" aria-label={label}>
      {Array.from({ length: ticks }, (_, i) => {
        const a = ((i + 0.5) / ticks) * Math.PI * 2 - Math.PI / 2;
        const outer = 90 + (i % 3) * 3;
        return (
          <line
            key={i}
            x1={r1(100 + Math.cos(a) * 62)}
            y1={r1(100 + Math.sin(a) * 62)}
            x2={r1(100 + Math.cos(a) * outer)}
            y2={r1(100 + Math.sin(a) * outer)}
            stroke={colorAt(i)}
            strokeWidth={Math.min(5, r1(230 / ticks))}
            strokeLinecap="round"
            className="iris-tick"
            style={{ animationDelay: `${i * 9}ms` }}
          />
        );
      })}
      <text x="100" y={caption ? 102 : 110} textAnchor="middle" fill="var(--text)" fontSize={center.length > 5 ? 22 : 30} fontWeight="700">
        {center}
      </text>
      {caption && (
        <text x="100" y="122" textAnchor="middle" fill="var(--text-muted)" fontSize="13" fontWeight="500">
          {caption}
        </text>
      )}
    </svg>
  );
}
