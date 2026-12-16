// The first look at a wallet. Every number comes from OnFRA tool results; the sentences are fixed templates,
// so nothing here is guessed by a language model.
import { isRecord } from "@/lib/utils";

/** One thing Iris noticed, with the numbers needed to draw it. ask is the question it naturally leads to. */
export type Finding = { ask?: string } & (
  | { kind: "flow"; text: string; received: number; sent: number }
  | { kind: "share"; text: string; pct: number }
  | { kind: "rhythm"; text: string; days: number; outOf: number }
  | { kind: "fees"; text: string; usd: number; transactions: number }
  | { kind: "note"; text: string }
);

export interface WalletScan {
  scannedAt: number;
  /** Last 90 days */
  txCount: number;
  activeDays: number;
  walletAgeDays: number;
  /** Last 30 days. Null when that lookup failed. */
  flow: { received: number; sent: number } | null;
  findings: Finding[];
  /** The token they move most, when one clearly leads. */
  topToken?: string;
}

export type ScanStep = "history" | "flow" | "people" | "fees";
export type ScanEvent =
  | { kind: "step"; step: ScanStep }
  | { kind: "result"; scan: WalletScan }
  | { kind: "error"; message: string };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const rec = (v: unknown) => (isRecord(v) ? v : {});
const usd = (n: number) =>
  `$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: n < 100 ? 2 : 0, maximumFractionDigits: n < 100 ? 2 : 0 })}`;

/** Fees are tiny, so "$0.00" would look like a mistake. */
export function feeInWords(n: number): string {
  if (n <= 0) return "nothing";
  return n < 0.01 ? "less than a cent" : usd(n);
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Names as MiniPay shows them. */
const PLAIN_TOKEN: Record<string, string> = { cUSD: "USDm", "USD₮": "USDT" };

function shareInWords(pct: number): string {
  if (pct >= 90) return "almost all";
  if (pct >= 70) return "about three quarters";
  if (pct >= 60) return "about two thirds";
  if (pct >= 52) return "more than half";
  if (pct >= 45) return "about half";
  if (pct >= 30) return "about a third";
  return `${Math.round(pct)}%`;
}

export function buildScan(profileRaw: unknown, flowRaw: unknown, peopleRaw: unknown, fees: { usd: number; transactions: number } | null, now = Date.now()): WalletScan {
  const profile = rec(profileRaw);
  const overview = rec(profile.wallet_overview);
  const money = rec(profile.financial_summary);
  const token = rec(profile.token_overview);
  const txCount = num(overview.total_transactions);
  const activeDays = num(overview.active_days);

  const cash = isRecord(flowRaw) && isRecord(flowRaw.cash_flow) ? flowRaw.cash_flow : null;
  const flow = cash ? { received: num(cash.total_inflow), sent: num(cash.total_outflow) } : null;

  const topToken =
    typeof token.dominant_token === "string" && num(token.dominant_token_share) >= 50 ? PLAIN_TOKEN[token.dominant_token] ?? token.dominant_token : undefined;

  const findings: Finding[] = [];
  if (txCount > 0) {
    if (flow && (flow.received > 0 || flow.sent > 0)) {
      const net = flow.received - flow.sent;
      const text =
        Math.abs(net) < 0.01
          ? "What came in matched what went out over the last 30 days."
          : net > 0
            ? `You received ${usd(net)} more than you sent in the last 30 days.`
            : `You sent ${usd(net)} more than you received in the last 30 days.`;
      findings.push({ kind: "flow", ask: net > 0 ? "What was the biggest payment in?" : "Where did it go?", text, received: flow.received, sent: flow.sent });
    }

    const list = isRecord(peopleRaw) && Array.isArray(peopleRaw.counterparties) ? peopleRaw.counterparties.filter(isRecord) : [];
    const moved = num(money.total_received_usd) + num(money.total_sent_usd);
    const top = list[0];
    if (top && moved > 0) {
      const pct = (num(top.total_volume_usd) / moved) * 100;
      if (pct >= 15) {
        findings.push({
          kind: "share",
          ask: "Who is it?",
          pct: Math.min(100, pct),
          text: `${capital(shareInWords(pct))} of the money you moved in 90 days was with one contact.`,
        });
      } else if (list.length > 2) findings.push({ kind: "note", ask: "Who do I send the most money to?", text: "Your money is well spread out. No single contact stands out." });
    }

    if (fees && fees.transactions > 0) {
      findings.push({
        kind: "fees",
        ask: "Is that a lot?",
        usd: fees.usd,
        transactions: fees.transactions,
        text: `Your network fees came to ${feeInWords(fees.usd)} in 90 days.`,
      });
    }

    const rhythm = rec(profile.activity).most_active_period;
    const when = rhythm === "weekdays" ? ", mostly on weekdays" : rhythm === "weekends" ? ", mostly on weekends" : "";
    if (activeDays > 1) {
      findings.push({ kind: "rhythm", ask: "What patterns can you see?", days: Math.min(90, activeDays), outOf: 90, text: `You moved money on ${activeDays} of the last 90 days${when}.` });
    }

    const share = num(token.dominant_token_share);
    if (findings.length < 3 && topToken) {
      findings.push({ kind: "share", ask: "How else do I use my wallet?", pct: Math.min(100, share), text: `${topToken} made up ${shareInWords(share)} of the value you moved in 90 days.` });
    }
  }

  return {
    scannedAt: now,
    txCount,
    activeDays,
    walletAgeDays: num(overview.wallet_age_days),
    flow,
    // Three is a reveal; more is a report.
    findings: findings.slice(0, 3),
    topToken,
  };
}
