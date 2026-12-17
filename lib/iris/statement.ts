// Makes statement files, and links that make one again. Server only.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { validZone } from "@/lib/utils";
import { loadLedger } from "@/lib/wallet-data/ledger";
import { parsePeriod } from "@/lib/wallet-data/period";

export interface StatementOrder {
  wallet: string;
  period: string;
  format: "pdf" | "csv";
  timeZone?: string;
}

const LINK_LASTS_MS = 24 * 3600_000;

/** Null when the wallet or the dates were not understood. */
export function readOrder(body: Record<string, unknown>): StatementOrder | null {
  const timeZone = validZone(body.timeZone);
  const { walletAddress: wallet, period } = body;
  if (typeof wallet !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(wallet) || typeof period !== "string" || !parsePeriod(period, Date.now(), timeZone)) return null;
  return { wallet, period, format: body.format === "csv" ? "csv" : "pdf", timeZone };
}

/** Made fresh each time. No copy is kept anywhere. */
export async function makeStatement({ wallet, period, format, timeZone }: StatementOrder): Promise<Response> {
  const headers = {
    "content-type": format === "csv" ? "text/csv; charset=utf-8" : "application/pdf",
    "content-disposition": `attachment; filename="iris-statement-${period.replace(/[^0-9a-z-]+/gi, "-")}.${format}"`,
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
  };
  if (usesAgent()) {
    const res = await askAgent("statement", { walletAddress: wallet, period, format, timeZone });
    if (!res.ok) throw new Error(`The agent answered ${res.status}`);
    return new Response(res.body, { headers: { ...headers, "x-payments": res.headers.get("x-payments") ?? "0" } });
  }
  const range = parsePeriod(period, Date.now(), timeZone);
  if (!range) throw new Error("The period was not understood");
  const ledger = await loadLedger(wallet, range.from);
  const payments = ledger.payments.filter((p) => p.at >= range.from && p.at <= range.to);
  const { statementCsv, statementPdf } = await import("@/lib/wallet-data/statement");
  const file = format === "csv" ? new TextEncoder().encode(`\ufeff${statementCsv(payments)}`) : await statementPdf(ledger, payments, range);
  return new Response(new Uint8Array(file), { headers: { ...headers, "x-payments": String(payments.length) } });
}

// The link holds what to make, signed with the key Iris already shares with the agent, so it cannot be changed or guessed.
const secret = process.env.ONFRA_AGENT_KEY?.trim() || randomBytes(32).toString("hex");
const sign = (body: string) => createHmac("sha256", secret).update(`iris-statement:${body}`).digest();

export function statementLink({ wallet, period, format, timeZone }: StatementOrder, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify([wallet, period, format, timeZone ?? null, now + LINK_LASTS_MS])).toString("base64url");
  return `/api/statement/${body}.${sign(body).toString("base64url")}`;
}

/** Null when the link was changed or is too old. */
export function readStatementLink(token: string, now = Date.now()): StatementOrder | null {
  const [body, mark, extra] = token.split(".");
  if (!body || !mark || extra !== undefined) return null;
  const given = Buffer.from(mark, "base64url");
  const right = sign(body);
  if (given.length !== right.length || !timingSafeEqual(given, right)) return null;
  const [walletAddress, period, format, timeZone, expires] = JSON.parse(Buffer.from(body, "base64url").toString()) as [string, string, string, string | null, number];
  return now > expires ? null : readOrder({ walletAddress, period, format, timeZone: timeZone ?? undefined });
}
