import { tokenColor } from "@/lib/iris/tokens";
import type { EyeDay } from "@/lib/wallet-data/explore";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Small, steady differences taken from the address, so two wallets with the same habits still look different. */
function randomFrom(address: string) {
  let h = 2166136261;
  for (const ch of address.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
}

/**
 * A wallet drawn as an eye. Each fibre is one day, clockwise from the top; longer means more money moved and the
 * colour is that day's main token. The pupil opens with everything moved in the period.
 */
export function WalletEye({ address, days, className = "" }: { address: string; days: EyeDay[]; className?: string }) {
  const random = randomFrom(address);
  const top = Math.max(...days.map((d) => d.usd), 0.01);
  const moved = days.reduce((s, d) => s + d.usd, 0);
  const pupil = r1(38 + Math.min(1, Math.log10(1 + moved) / 4.5) * 34);
  const reach = 138 - pupil - 8;
  const texture = Array.from({ length: 150 }, () => ({ a: random() * Math.PI * 2, from: random(), long: 0.15 + random() * 0.35 }));
  const point = (a: number, r: number) => [r1(150 + Math.cos(a) * r), r1(150 + Math.sin(a) * r)];

  return (
    <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" className={className} role="img" aria-label="Your iris, drawn from the last 90 days of your wallet">
      <circle cx={150} cy={150} r={146} fill="#2B2436" />
      <circle cx={150} cy={150} r={143} fill="none" stroke="#BDA5E5" strokeWidth={5} />
      <g stroke="#8F74C4" strokeOpacity={0.42} strokeWidth={1.4} strokeLinecap="round">
        {texture.map((t, i) => {
          const [x1, y1] = point(t.a, pupil + 6 + t.from * reach * 0.6);
          const [x2, y2] = point(t.a + 0.02, pupil + 6 + Math.min(1, t.from * 0.6 + t.long) * reach);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      {days.map((d, i) => {
        const a = ((i + 0.5) / days.length) * Math.PI * 2 - Math.PI / 2 + (random() - 0.5) * 0.03;
        const length = d.token ? 0.34 + 0.66 * Math.sqrt(d.usd / top) : 0.1;
        const [x1, y1] = point(a, pupil + 5);
        const [x2, y2] = point(a, pupil + 5 + reach * length);
        return (
          <line
            key={d.at}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={d.token ? tokenColor(d.token) : "#6E6380"}
            strokeWidth={d.token ? 5 : 2}
            strokeLinecap="round"
            className="iris-tick"
            style={{ animationDelay: `${i * 12}ms` }}
          />
        );
      })}
      <circle cx={150} cy={150} r={pupil} fill="#101010" />
      <circle cx={r1(150 - pupil * 0.36)} cy={r1(150 - pupil * 0.4)} r={r1(pupil * 0.19)} fill="#FFFFFF" />
    </svg>
  );
}
