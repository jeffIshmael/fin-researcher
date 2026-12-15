// The first look at a wallet. Every number comes from OnFRA tool results; the sentences are fixed templates,
// so nothing here is guessed by a language model.
import { isRecord } from "@/lib/utils";

/** One thing Iris noticed, with the numbers needed to draw it. */
export type Finding =
  | { kind: "flow"; text: string; received: number; sent: number }
  | { kind: "share"; text: string; pct: number }
  | { kind: "rhythm"; text: string; days: number; outOf: number }
  | { kind: "fees"; text: string; usd: number; transactions: number }
  | { kind: "recurring"; text: string; rows: { name: string; usd: number; when: string }[] }
  | { kind: "statement"; text: string }
  | { kind: "note"; text: string };

export interface WalletScan {
  scannedAt: number;
  /** Last 90 days */
  txCount: number;
  activeDays: number;
  walletAgeDays: number;
  /** Last 30 days. Null when that lookup failed. */
  flow: { received: number; sent: number } | null;
  findings: Finding[];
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

  const findings: Finding[] = [];
  if (txCount > 0) {
    if (flow && (flow.received > 0 || flow.sent > 0)) {
      const net = flow.received - flow.sent;
      const text =
        Math.abs(net) < 0.01
          ? "Money in matched money out over the last 30 days."
          : net > 0
            ? `You kept ${usd(net)} over the last 30 days.`
            : `You sent ${usd(net)} more than came in over the last 30 days.`;
      findings.push({ kind: "flow", text, received: flow.received, sent: flow.sent });
    }

    const list = isRecord(peopleRaw) && Array.isArray(peopleRaw.counterparties) ? peopleRaw.counterparties.filter(isRecord) : [];
    const moved = num(money.total_received_usd) + num(money.total_sent_usd);
    const top = list[0];
    if (top && moved > 0) {
      const pct = (num(top.total_volume_usd) / moved) * 100;
      const who = top.entity_type === "wallet" ? "person" : "contact";
      if (pct >= 15) {
        findings.push({ kind: "share", pct: Math.min(100, pct), text: `One ${who} is behind ${shareInWords(pct)} of the money you moved in 90 days.` });
      } else if (list.length > 2) findings.push({ kind: "note", text: `Your money is well spread out. No single ${who} stands out.` });
    }

    if (fees && fees.transactions > 0) {
      findings.push({
        kind: "fees",
        usd: fees.usd,
        transactions: fees.transactions,
        text: `You paid ${feeInWords(fees.usd)} in network fees over 90 days.`,
      });
    }

    const rhythm = rec(profile.activity).most_active_period;
    const when = rhythm === "weekdays" ? ", mostly on weekdays" : rhythm === "weekends" ? ", mostly on weekends" : "";
    if (activeDays > 1) {
      findings.push({ kind: "rhythm", days: Math.min(90, activeDays), outOf: 90, text: `You moved money on ${activeDays} of the last 90 days${when}.` });
    }

    const share = num(token.dominant_token_share);
    if (findings.length < 3 && typeof token.dominant_token === "string" && share >= 50) {
      findings.push({ kind: "share", pct: Math.min(100, share), text: `${token.dominant_token} is your favourite. It makes up ${shareInWords(share)} of what you move.` });
    }
  }

  return {
    scannedAt: now,
    txCount,
    activeDays,
    walletAgeDays: num(overview.wallet_age_days),
    flow,
    findings: findings.slice(0, 4),
  };
}
