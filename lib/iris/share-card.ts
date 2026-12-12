import type { WrappedData } from "@/lib/iris/types";
import { formatMoney } from "@/lib/iris/adapter";

/**
 * Draws a 1080 x 1920 PNG share card on an offscreen canvas.
 * Never includes wallet addresses or transaction hashes.
 */
export async function renderWrappedSharePng(
  data: WrappedData,
  opts: { currency: string; hideAmounts: boolean; showNames: boolean },
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Solid --bg
  ctx.fillStyle = "#101010";
  ctx.fillRect(0, 0, 1080, 1920);

  // Iris glyph at top
  const cx = 540;
  const cy = 280;
  ctx.fillStyle = "#D6C2F5";
  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#BDA5E5";
  ctx.lineWidth = 48;
  ctx.setLineDash([7.5, 13]);
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#101010";
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();

  // Display headline
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 84px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText("My 2026,", 96, 560);
  ctx.fillText("understood.", 96, 660);

  // 3 key facts
  const facts: { label: string; value: string }[] = [
    {
      label: "Received",
      value: opts.hideAmounts ? "••••" : formatMoney(data.received, opts.currency, false),
    },
    {
      label: "Sent",
      value: opts.hideAmounts ? "••••" : formatMoney(data.sent, opts.currency, false),
    },
    {
      label: "Busiest month",
      value: data.busiestMonth,
    },
  ];

  let y = 860;
  for (const f of facts) {
    ctx.fillStyle = "#211E27";
    ctx.fillRect(96, y, 888, 190);
    ctx.strokeStyle = "#2E2A36";
    ctx.lineWidth = 2;
    ctx.strokeRect(96, y, 888, 190);

    ctx.fillStyle = "#A9A5AD";
    ctx.font = '500 32px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(f.label, 140, y + 66);

    ctx.fillStyle = f.label === "Received" ? "#D6C2F5" : "#FFFFFF";
    ctx.font = '700 60px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(f.value, 140, y + 144);
    y += 224;
  }

  if (opts.showNames && data.topPeople[0]?.label) {
    ctx.fillStyle = "#A9A5AD";
    ctx.font = '500 34px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`Top contact: ${data.topPeople[0].label}`, 96, 1600);
  }

  // Wordmark & tagline at bottom
  ctx.fillStyle = "#D6C2F5";
  ctx.font = '650 56px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillText("Iris", 96, 1760);

  ctx.fillStyle = "#A9A5AD";
  ctx.font = '500 34px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillText("Understand your money.", 96, 1816);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

