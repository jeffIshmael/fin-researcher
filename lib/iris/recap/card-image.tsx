// The finished recap card as a picture, made on the server so that WhatsApp and X can show it under a link.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { RecapCard } from "@/lib/iris/recap/card";

const TINTS = ["#F9C07A", "#F5AFC9", "#D6C2F5", "#9CCBF7", "#93E3B0", "#F2E08A"];
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The eye with twelve months of lines around it, longer for busier months. */
function eye(levels: number[]): string {
  const PER_MONTH = 11;
  const total = levels.length * PER_MONTH;
  const lines = levels.flatMap((level, m) =>
    Array.from({ length: PER_MONTH }, (_, i) => {
      const k = m * PER_MONTH + i;
      const a = ((k + 0.5) / total) * Math.PI * 2 - Math.PI / 2;
      // Lines rise towards the middle of their month, so twelve soft petals appear.
      const rise = Math.sin(((i + 0.5) / PER_MONTH) * Math.PI);
      const end = 268 + (level / 9) * 190 * (0.55 + 0.45 * rise) + (k % 3) * 6;
      return `<line x1="${r1(500 + Math.cos(a) * 238)}" y1="${r1(500 + Math.sin(a) * 238)}" x2="${r1(500 + Math.cos(a) * end)}" y2="${r1(500 + Math.sin(a) * end)}" stroke="${TINTS[m % TINTS.length]}"/>`;
    }),
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><g stroke-width="9" stroke-linecap="round">${lines.join("")}</g><circle cx="500" cy="500" r="206" fill="#D6C2F5"/><circle cx="500" cy="500" r="108" fill="#1C1040"/><circle cx="458" cy="456" r="25" fill="#fff"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Cents only matter in small amounts. */
const dollars = (cents: number) => `$${(cents / 100).toLocaleString("en-US", cents >= 10_000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

export async function cardImage(card: RecapCard, shape: "portrait" | "wide", headers?: Record<string, string>): Promise<ImageResponse> {
  const [medium, bold] = await Promise.all([font("Roboto-Medium.woff"), font("Roboto-ExtraBold.woff")]);
  const wide = shape === "wide";
  const facts: [string, string, string?][] = [
    ...(card.amounts ? ([["Came in", dollars(card.amounts.in), "#4ADE80"], ["Went out", dollars(card.amounts.out), "#FB923C"]] as [string, string, string][]) : []),
    ["Payments", card.payments.toLocaleString("en-US")],
    ["Days active", String(card.activeDays)],
    ...(card.month ? ([["Busiest month", card.month]] as [string, string][]) : []),
    ...(card.token ? ([["Go-to token", card.token]] as [string, string][]) : []),
  ];
  const shown = wide ? facts.slice(0, 4) : facts;
  const long = (card.personality?.length ?? 0) > 15;
  // More words need more room, so the eye steps back.
  const crowd = wide ? 0 : Number(long) + Number(card.amounts !== null);
  const [eyeSize, eyeRight, eyeTop] = wide ? [700, -110, -35] : [[1080, -190, -240], [880, -150, -220], [700, -110, -170]][crowd];
  const pad = wide ? 64 : 84;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#2C1B5E", color: "#FFFFFF", fontFamily: "Roboto", fontWeight: 500 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={eye(card.levels)} alt="" width={eyeSize} height={eyeSize} style={{ position: "absolute", right: eyeRight, top: eyeTop }} />
        <div style={{ position: "absolute", left: pad, right: pad, bottom: wide ? 52 : 76, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: wide ? 34 : 46, color: "#D6C2F5" }}>My 2026 in money</div>
          <div style={{ display: "flex", fontSize: wide ? (long ? 62 : 76) : long ? 96 : 112, lineHeight: 1.02, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 10, maxWidth: wide ? 590 : 912 }}>{card.personality ?? "Just getting started"}</div>
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: wide ? 26 : 44, width: wide ? 560 : "100%" }}>
            {shown.map(([k, v, color]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column", width: "50%", marginBottom: wide ? 18 : 30 }}>
                <div style={{ display: "flex", fontSize: wide ? 24 : 34, color: "#B9A3EE" }}>{k}</div>
                <div style={{ display: "flex", fontSize: wide ? 40 : 60, fontWeight: 800, letterSpacing: "-0.01em", color: color ?? "#FFFFFF" }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: wide ? 10 : 22 }}>
            <div style={{ display: "flex", fontSize: wide ? 36 : 50, fontWeight: 800 }}>Iris</div>
            <div style={{ display: "flex", fontSize: wide ? 24 : 34, color: "#B9A3EE", marginLeft: 18 }}>A year of money on Celo</div>
          </div>
        </div>
      </div>
    ),
    {
      width: wide ? 1200 : 1080,
      height: wide ? 630 : 1350,
      fonts: [
        { name: "Roboto", data: medium, weight: 500, style: "normal" },
        { name: "Roboto", data: bold, weight: 800, style: "normal" },
      ],
      headers,
    },
  );
}
