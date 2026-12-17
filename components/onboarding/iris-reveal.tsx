import { IrisGlyph, type IrisGlyphState } from "@/components/iris/iris-glyph";
import { formatFee, formatMoney } from "@/lib/iris/adapter";
import type { Finding } from "@/lib/iris/scan";

const FIBRES = 90;
const r1 = (n: number) => Math.round(n * 10) / 10;

const LINES = Array.from({ length: FIBRES }, (_, i) => {
  const a = ((i + 0.5) / FIBRES) * Math.PI * 2 - Math.PI / 2;
  const outer = 91 + (i % 3) * 3;
  return { x1: r1(100 + Math.cos(a) * 66), y1: r1(100 + Math.sin(a) * 66), x2: r1(100 + Math.cos(a) * outer), y2: r1(100 + Math.sin(a) * outer) };
});

/** The light that travels around while she reads: ten fibres, the first one brightest. Drawn over the others. */
const GLOW = LINES.slice(0, 10).reverse();

export interface RevealChart {
  parts: { share: number; color: string }[];
  center: string;
  caption?: string;
  label: string;
}

/** What the iris shows for one finding. */
export function chartOf(f: Finding, hideAmounts: boolean): RevealChart | null {
  if (f.kind === "flow") {
    if (hideAmounts) return { parts: [], center: "••••", caption: "hidden", label: "Amounts hidden" };
    const net = f.received - f.sent;
    const total = f.received + f.sent;
    return {
      parts: [
        { share: f.received / total, color: "var(--in)" },
        { share: f.sent / total, color: "var(--out)" },
      ],
      center: formatMoney(Math.abs(net)),
      caption: net >= 0 ? "more in" : "more out",
      label: `${formatMoney(f.received)} in, ${formatMoney(f.sent)} out`,
    };
  }
  if (f.kind === "share") return { parts: [{ share: f.pct / 100, color: "var(--accent)" }], center: `${Math.round(f.pct)}%`, label: f.text };
  if (f.kind === "rhythm") return { parts: [{ share: f.days / f.outOf, color: "var(--accent)" }], center: String(f.days), caption: `of ${f.outOf} days`, label: f.text };
  if (f.kind === "fees") {
    return {
      parts: [{ share: 1, color: "var(--accent)" }],
      center: formatFee(f.usd, hideAmounts),
      caption: `${f.transactions} ${f.transactions === 1 ? "transaction" : "transactions"}`,
      label: hideAmounts ? "Amounts hidden" : f.text,
    };
  }
  return null;
}

/**
 * The Iris Reveal. While the wallet is read, the fibres around the eye light up, a quarter for each part that has really
 * finished. Then the eye blinks, and the same fibres are the chart, with the main figure in its pupil.
 */
export function IrisReveal({
  eye,
  lit,
  looking = false,
  slow = false,
  shut = false,
  chart,
}: {
  eye: IrisGlyphState;
  /** Share of the fibres that glow, 0 to 1. */
  lit: number;
  /** Looks to the side, where the figures appear. */
  looking?: boolean;
  slow?: boolean;
  shut?: boolean;
  chart?: RevealChart | null;
}) {
  const ends = chart?.parts.map((_, i) => chart.parts.slice(0, i + 1).reduce((s, p) => s + p.share, 0)) ?? [];
  const colorAt = (i: number) => {
    const at = (i + 0.5) / FIBRES;
    if (!chart) return at < lit ? "var(--accent)" : "var(--border)";
    const k = ends.findIndex((end) => at < end);
    return k === -1 ? "var(--border)" : chart.parts[k].color;
  };
  const long = chart ? chart.center.length : 0;
  return (
    <div
      className={`relative aspect-square h-full max-h-[216px] shrink-0 ${slow ? "reveal-slow" : ""}`}
      style={{ "--gx": looking ? 9 : 0 } as React.CSSProperties}
      role="img"
      aria-label={chart ? chart.label : "Iris is looking at your wallet"}
    >
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
        {LINES.map((l, i) => (
          <line key={i} {...l} className="reveal-fibre" stroke={colorAt(i)} strokeWidth="2.6" strokeLinecap="round" style={{ transitionDelay: `${chart ? i * 5 : (i % 23) * 22}ms` }} />
        ))}
        {!chart && eye === "thinking" && (
          <g className="reveal-sweep">
            {GLOW.map((l, i) => (
              <line key={i} {...l} stroke="var(--accent)" strokeOpacity={0.75 - i * 0.07} strokeWidth="2.6" strokeLinecap="round" />
            ))}
          </g>
        )}
      </svg>
      <div key={chart ? "chart" : "eye"} className={`absolute inset-[21%] ${shut ? "reveal-shut" : chart ? "reveal-open" : ""}`} aria-hidden>
        {chart ? (
          <svg viewBox="0 0 116 116" className="h-full w-full">
            <circle cx="58" cy="58" r="57" fill="var(--accent)" />
            <circle cx="58" cy="58" r="50" fill="var(--iris-pupil)" />
            <circle cx="35" cy="29" r="4.5" fill="var(--iris-light)" />
            <text x="58" y={chart.caption ? 62 : 68} textAnchor="middle" fill="#FFFFFF" fontSize={long > 8 ? 17 : long > 6 ? 21 : 27} fontWeight="700">
              {chart.center}
            </text>
            {chart.caption && (
              <text x="58" y="80" textAnchor="middle" fill="#CFC8DB" fontSize="12.5" fontWeight="500">
                {chart.caption}
              </text>
            )}
          </svg>
        ) : (
          <IrisGlyph size="100%" state={looking && eye === "thinking" ? "static" : eye} />
        )}
      </div>
    </div>
  );
}

/** The same idea, small, for the second finding. */
export function MiniIris({ chart }: { chart: RevealChart }) {
  const startOf = (i: number) => chart.parts.slice(0, i).reduce((s, p) => s + p.share, 0);
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0 -rotate-90" aria-hidden>
      <circle cx="22" cy="22" r="17" fill="none" stroke="var(--border)" strokeWidth="7" />
      {chart.parts.map((p, i) => (
        <circle key={i} cx="22" cy="22" r="17" fill="none" stroke={p.color} strokeWidth="7" pathLength={100} strokeDasharray={`${r1(p.share * 100)} 100`} strokeDashoffset={-r1(startOf(i) * 100)} />
      ))}
    </svg>
  );
}
