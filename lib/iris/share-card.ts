import type { YearReview } from "@/lib/wallet-data/insights";
import { formatFee, formatMoney } from "@/lib/iris/adapter";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export interface ShareOptions {
  showAmounts: boolean;
  /** Only a name the person chose to show. Never an address. */
  name: string | null;
}

export function shareFacts(y: YearReview, o: ShareOptions): [string, string][] {
  const facts: [string, string][] = [
    ["Payments", String(y.payments)],
    ["People", String(y.people)],
  ];
  if (o.showAmounts) facts.push(["Came in", formatMoney(y.received)], ["Went out", formatMoney(y.sent)], ["Fees", formatFee(y.fees.usd)]);
  if (y.busiestMonth !== null) facts.push(["Biggest month", MONTHS[y.busiestMonth]]);
  if (o.name) facts.push(["Number one", o.name]);
  return facts.slice(0, 8);
}

/** Draws a 1080 x 1920 story. Never includes wallet addresses or transaction references. */
export async function renderWrappedSharePng(y: YearReview, o: ShareOptions): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
  await document.fonts.ready;

  ctx.fillStyle = "#101010";
  ctx.fillRect(0, 0, 1080, 1920);

  // The eye, large and cropped by the corner
  const cx = 790;
  const cy = 330;
  ctx.fillStyle = "#D6C2F5";
  ctx.beginPath();
  ctx.arc(cx, cy, 420, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8F74C4";
  ctx.lineCap = "round";
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const inner = 205 + (i % 3) * 14;
    const outer = 340 + (i % 4) * 14;
    ctx.lineWidth = 12 + (i % 3) * 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.fillStyle = "#101010";
  ctx.beginPath();
  ctx.arc(cx, cy, 165, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx - 62, cy - 66, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#A9A5AD";
  ctx.font = font(500, 44);
  ctx.fillText(`My ${y.year} with Iris`, 88, 910);

  // Name, wrapped onto as many lines as it needs
  ctx.fillStyle = "#FFFFFF";
  ctx.font = font(700, 112);
  let line = "";
  let top = 1030;
  for (const word of (y.personality?.name ?? "Just getting started").split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > 904) {
      ctx.fillText(line, 88, top);
      top += 116;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, 88, top);

  shareFacts(y, o).forEach(([label, value], i) => {
    const x = 88 + (i % 2) * 470;
    const at = top + 120 + Math.floor(i / 2) * 142;
    ctx.fillStyle = "#A9A5AD";
    ctx.font = font(500, 36);
    ctx.fillText(label, x, at);
    ctx.fillStyle = "#D6C2F5";
    ctx.font = font(700, 58);
    ctx.fillText(value, x, at + 62, 430);
  });

  ctx.fillStyle = "#FFFFFF";
  ctx.font = font(700, 52);
  ctx.fillText("Iris", 88, 1832);
  ctx.fillStyle = "#A9A5AD";
  ctx.font = font(500, 38);
  ctx.fillText("Understand your money.", 190, 1830);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
