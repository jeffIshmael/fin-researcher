// The first look at a wallet. Every number comes from OnFRA tool results; the sentences are fixed templates,
// so nothing here is guessed by a language model.
import { isRecord } from "@/lib/utils";

/** One thing Iris noticed, with the numbers needed to draw it. ask is the question it leads to, question the same in full. */
export type Finding = { ask?: string; question?: string } & (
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
/** Something already counted while the rest is still being read. */
export interface ScanFact {
  id: "transactions" | "days" | "in" | "out" | "contacts";
  value: number;
}
export type ScanEvent =
  | { kind: "step"; step: ScanStep; facts?: ScanFact[] }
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

/** Names as MiniPay shows them. */
const PLAIN_TOKEN: Record<string, string> = { cUSD: "USDm", "USD₮": "USDT" };

/** What one finished step already tells, so the wait shows real figures as they come in. */
export function factsFrom(step: ScanStep, raw: unknown): ScanFact[] {
  const data = rec(raw);
  const facts: ScanFact[] = [];
  const add = (id: ScanFact["id"], v: unknown) => {
    if (num(v) > 0) facts.push({ id, value: num(v) });
  };
  if (step === "history") {
    add("transactions", rec(data.wallet_overview).total_transactions);
    add("days", rec(data.wallet_overview).active_days);
  } else if (step === "flow") {
    add("in", rec(data.cash_flow).total_inflow);
    add("out", rec(data.cash_flow).total_outflow);
  } else if (step === "people") add("contacts", data.total_counterparties);
  return facts;
}

/** In and out this close together count as balanced: under a tenth of what moved. */
const BALANCED = 0.1;
/** Below these a share says little, so it is left out. */
const CONTACT_SHARE = 25;
const TOKEN_SHARE = 50;
/** Two make a first impression; more is a report. */
const MOST = 2;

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

  // Strongest first. Anything weak is left out, not used to fill a space.
  const findings: Finding[] = [];
  const weak: Finding[] = [];
  if (txCount > 0) {
    const total = flow ? flow.received + flow.sent : 0;
    if (flow && total > 0) {
      const net = flow.received - flow.sent;
      const both = { kind: "flow" as const, received: flow.received, sent: flow.sent };
      if (Math.abs(net) / total < BALANCED) {
        weak.push({
          ...both,
          ask: "Where did most of it go?",
          question: "Where did my money go in the last 30 days?",
          text: "The money coming in and going out was almost balanced in the last 30 days.",
        });
      } else if (net > 0) {
        findings.push({
          ...both,
          ask: "What was the biggest payment in?",
          question: "What was the biggest payment I received in the last 30 days?",
          text: `You received ${usd(net)} more than you sent in the last 30 days.`,
        });
      } else {
        findings.push({
          ...both,
          ask: "Where did most of it go?",
          question: "Where did my money go in the last 30 days?",
          text: `You sent ${usd(net)} more than you received in the last 30 days.`,
        });
      }
    }

    const list = isRecord(peopleRaw) && Array.isArray(peopleRaw.counterparties) ? peopleRaw.counterparties.filter(isRecord) : [];
    const moved = num(money.total_received_usd) + num(money.total_sent_usd);
    const contact = list[0] && moved > 0 ? Math.min(100, (num(list[0].total_volume_usd) / moved) * 100) : 0;
    if (contact >= CONTACT_SHARE) {
      findings.push({
        kind: "share",
        ask: "Who do I move the most money with?",
        pct: contact,
        text: contact > 99.5 ? "All the money you moved in 90 days was with one contact." : `About ${Math.round(contact)}% of the money you moved in 90 days was with one contact.`,
      });
    }

    const rhythm = rec(profile.activity).most_active_period;
    const when = rhythm === "weekdays" ? ", mostly on weekdays" : rhythm === "weekends" ? ", mostly on weekends" : "";
    if (activeDays > 1) {
      const days = Math.min(90, activeDays);
      findings.push({
        kind: "rhythm",
        ask: "What patterns can you see?",
        question: "What patterns can you see in my activity?",
        days,
        outOf: 90,
        text: `You moved money on ${days} of the last 90 days${when}.`,
      });
    }

    const share = Math.min(100, num(token.dominant_token_share));
    if (topToken && share >= TOKEN_SHARE) {
      findings.push({
        kind: "share",
        ask: "How do I use my tokens?",
        question: "Which tokens do I use, and how much moved in each in the last 90 days?",
        pct: share,
        text: share > 99.5 ? `Everything you moved in the last 90 days was in ${topToken}.` : `${topToken} made up about ${Math.round(share)}% of the value you moved in the last 90 days.`,
      });
    }

    if (fees && fees.transactions > 0) {
      weak.push({
        kind: "fees",
        ask: "How much am I spending on fees?",
        question: "How much have I paid in network fees in the last 90 days, and is that a lot?",
        usd: fees.usd,
        transactions: fees.transactions,
        text: `Your network fees came to ${feeInWords(fees.usd)} in the last 90 days.`,
      });
    }
  }

  return {
    scannedAt: now,
    txCount,
    activeDays,
    walletAgeDays: num(overview.wallet_age_days),
    flow,
    findings: [...findings, ...weak].slice(0, MOST),
    topToken,
  };
}
