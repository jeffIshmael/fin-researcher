import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { counted, summarizeFees } from "@/lib/wallet-data/insights";
import type { Ledger, Payment } from "@/lib/wallet-data/ledger";
import type { Period } from "@/lib/wallet-data/period";

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const feeMoney = (n: number) => (n > 0 && n < 0.01 ? "under $0.01" : money(n));
const amountOf = (p: Payment) => `${p.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${p.token}`;
const kindOf = (p: Payment) => (p.swap ? "Swap" : p.direction === "in" ? "Received" : "Sent");
const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function totals(payments: Payment[]) {
  const add = (d: "in" | "out") => payments.filter((p) => p.direction === d && counted(p)).reduce((s, p) => s + (p.usd as number), 0);
  return { received: add("in"), sent: add("out") };
}

export function statementCsv(payments: Payment[]): string {
  // A leading =, +, - or @ would run as a formula in a spreadsheet, and token names are written by strangers.
  const cell = (v: string | number) => {
    const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = payments.map((p) => [
    new Date(p.at).toISOString(), kindOf(p), p.direction, p.amount, p.token, p.usd === null ? "" : p.usd.toFixed(2), p.other, p.otherName ?? "", p.hash,
  ]);
  return [["Date (UTC)", "Type", "Direction", "Amount", "Token", "USD value", "Other wallet", "Name", "Transaction"], ...rows]
    .map((r) => r.map(cell).join(","))
    .join("\r\n");
}

const INK = rgb(0.063, 0.063, 0.063);
const GREY = rgb(0.42, 0.4, 0.45);
const LINE = rgb(0.87, 0.86, 0.9);
const LAVENDER = rgb(0.839, 0.761, 0.961);
const FIBRE = rgb(0.56, 0.455, 0.769);
const W = 595;
const H = 842;
const M = 44;
const COL = { date: M, type: 122, who: 182, token: 372, usd: W - M };

export async function statementPdf(ledger: Ledger, payments: Payment[], period: Period): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Iris statement");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  // The built-in fonts only cover Latin text.
  const safe = (s: string) => s.replace(/₮/g, "T").replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
  const put = (pg: PDFPage, s: string, x: number, y: number, size = 9.5, f: PDFFont = font, color = INK) => pg.drawText(safe(s), { x, y, size, font: f, color });
  const right = (pg: PDFPage, s: string, x: number, y: number, size = 9.5, f: PDFFont = font, color = INK) =>
    put(pg, s, x - f.widthOfTextAtSize(safe(s), size), y, size, f, color);
  const rule = (pg: PDFPage, y: number) => pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });

  let page = pdf.addPage([W, H]);
  const cx = M + 15;
  page.drawCircle({ x: cx, y: H - 59, size: 15, color: LAVENDER });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    page.drawLine({ start: { x: cx + Math.cos(a) * 8, y: H - 59 + Math.sin(a) * 8 }, end: { x: cx + Math.cos(a) * 12.5, y: H - 59 + Math.sin(a) * 12.5 }, thickness: 0.9, color: FIBRE });
  }
  page.drawCircle({ x: cx, y: H - 59, size: 6, color: INK });
  put(page, "Statement", M + 42, H - 66, 20, bold);
  right(page, `Made by Iris on ${day(Date.now())}`, W - M, H - 63, 9.5, font, GREY);

  const start = period.from > 0 ? period.from : (payments[payments.length - 1]?.at ?? period.to);
  put(page, `${day(start)} to ${day(period.to)}`, M, H - 112, 13, bold);
  put(page, `Wallet ${ledger.wallet}`, M, H - 129, 9.5, font, GREY);

  const t = totals(payments);
  const boxes: [string, string][] = [
    ["Received", money(t.received)],
    ["Sent", money(t.sent)],
    ["Network fees", feeMoney(summarizeFees(ledger, period).total_usd)],
    ["Payments", String(payments.length)],
  ];
  boxes.forEach(([label, value], i) => {
    const x = M + i * ((W - 2 * M) / 4);
    put(page, label, x, H - 168, 9.5, font, GREY);
    put(page, value, x, H - 186, 14, bold);
  });

  const head = (pg: PDFPage, y: number) => {
    put(pg, "Date", COL.date, y, 9, bold, GREY);
    put(pg, "Type", COL.type, y, 9, bold, GREY);
    put(pg, "With", COL.who, y, 9, bold, GREY);
    put(pg, "Amount", COL.token, y, 9, bold, GREY);
    right(pg, "US dollars", COL.usd, y, 9, bold, GREY);
    rule(pg, y - 7);
    return y - 22;
  };
  let y = head(page, H - 222);
  for (const p of payments) {
    if (y < 78) {
      page = pdf.addPage([W, H]);
      y = head(page, H - 56);
    }
    const short = `${p.other.slice(0, 8)}...${p.other.slice(-6)}`;
    put(page, day(p.at), COL.date, y);
    put(page, kindOf(p), COL.type, y);
    put(page, p.otherName ? `${p.otherName.slice(0, 18)} (${p.other.slice(0, 6)}...${p.other.slice(-4)})` : short, COL.who, y);
    put(page, amountOf(p).slice(0, 24), COL.token, y);
    right(page, p.usd === null ? "not priced" : `${p.swap ? "" : p.direction === "in" ? "+" : "-"}${money(p.usd)}`, COL.usd, y, 9.5, p.usd === null ? font : bold, p.usd === null ? GREY : INK);
    y -= 18;
  }
  if (payments.length === 0) put(page, "No payments in this period.", M, y, 10.5, font, GREY);

  const notes = [
    "Made from public records on Celo. Check any payment by searching this wallet at celoscan.io.",
    `USDT, USDC, USDm and USAT count as $1. CELO uses today's price. Swaps and unpriced tokens are listed but not in the totals.${ledger.complete ? "" : " Older activity in this period is missing."}`,
  ];
  pdf.getPages().forEach((pg, i, all) => {
    rule(pg, 54);
    put(pg, notes[0], M, 41, 7.5, font, GREY);
    put(pg, notes[1], M, 30, 7.5, font, GREY);
    right(pg, `${i + 1} of ${all.length}`, W - M, 41, 7.5, font, GREY);
  });
  return pdf.save();
}
