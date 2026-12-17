import type { ChatErrorResponse, ChatStreamEvent, ResultCardData } from "@/lib/types";
import type { IrisBlock, IrisChatMessage, IrisContext, IrisEvent } from "@/lib/iris/types";
import { aliasFor } from "@/lib/iris/alias";
import { readNdjson } from "@/lib/iris/ndjson";
import { signedHeaders } from "@/lib/iris/session";
import { isRecord } from "@/lib/utils";

export function isWrappedWindowOpen(now = new Date()): boolean {
  const start = new Date("2026-12-01T00:00:00Z");
  const end = new Date("2027-01-31T23:59:59Z");
  return now >= start && now <= end;
}

export function formatMoney(amount: number, currency = "USD", hidden = false, signed = false): string {
  if (hidden) return "••••";
  const abs = Math.abs(amount);
  const symbol = currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  const formatted = abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!signed) return `${symbol}${formatted}`;
  if (amount > 0) return `+${symbol}${formatted}`;
  if (amount < 0) return `−${symbol}${formatted}`;
  return `${symbol}${formatted}`;
}

/** Network fees are usually fractions of a cent, and "$0.00" would read as an error. */
export function formatFee(usd: number, hidden = false): string {
  if (hidden) return "••••";
  if (usd <= 0) return "$0";
  return usd < 0.01 ? "under 1¢" : formatMoney(usd);
}

export function maskAmountsInText(text: string, hidden: boolean): string {
  if (!hidden) return text;
  return text.replace(/([+\-−]?[$€£]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|cUSD|USDT|USDC|EUR|GBP)\b)/gi, "••••");
}

export function resolvePersonLabel(
  address: string | undefined,
  fallbackLabel: string | undefined,
  labels: Record<string, string>,
): string {
  if (address) {
    const saved = labels[address.toLowerCase()];
    if (saved) return saved;
  }
  if (fallbackLabel && !/^0x[0-9a-fA-F]{10,}/.test(fallbackLabel)) {
    return fallbackLabel;
  }
  return address ? aliasFor(address) : "Someone new";
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

const list = (v: unknown) => (Array.isArray(v) ? v.filter(isRecord) : []);
const obj = (v: unknown): Record<string, unknown> => (isRecord(v) ? v : {});
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

/** "2026-11" becomes "November 2026", "30d" becomes "Last 30 days". */
export function periodInWords(raw: unknown): string {
  const s = String(isRecord(raw) ? (raw.label ?? "") : (raw ?? "")).toLowerCase();
  const date = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d+)\s*d$/))) return `Last ${m[1]} days`;
  if ((m = s.match(/^(\d+)\s*y$/))) return m[1] === "1" ? "Last year" : `Last ${m[1]} years`;
  if ((m = s.match(/^(\d{4})-(\d{2})$/))) {
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  if ((m = s.match(/^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/))) return `${date(m[1])} to ${date(m[2])}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return date(s);
  if (/^(today|yesterday|(this|last) (month|year))$/.test(s)) return s.charAt(0).toUpperCase() + s.slice(1);
  if (/^\d{4}$/.test(s)) return s;
  if (s.startsWith("all")) return "All time";
  return "This period";
}

/** Turns OnFRA tool results into the cards shown under an answer. Unknown shapes show no card rather than a wrong one. */
export function mapResultCardToBlocks(card: ResultCardData, labels: Record<string, string>): IrisBlock[] {
  const data = card.data;
  if (!isRecord(data)) return [];

  switch (card.tool) {
    case "get_cash_flow_summary":
    case "analyze_wallet": {
      const flow = card.tool === "analyze_wallet" ? obj(data.financial_summary) : obj(data.cash_flow);
      const received = num(flow.total_inflow) ?? num(flow.total_received_usd);
      const sent = num(flow.total_outflow) ?? num(flow.total_sent_usd);
      if (received === null || sent === null || received + sent === 0) return [];
      return [{ type: "flow", received, sent, period: periodInWords(data.period) }];
    }

    case "get_dominant_counterparties": {
      const people = list(data.counterparties)
        .slice(0, 5)
        .flatMap((c) => {
          const address = str(c.address);
          const volume = num(c.total_volume_usd);
          if (!address || volume === null) return [];
          const known = str(c.label);
          return [
            {
              address,
              label: labels[address.toLowerCase()] ?? known,
              volume,
              count: num(c.interaction_count) ?? undefined,
              direction: c.direction === "incoming" ? ("in" as const) : c.direction === "both" ? ("both" as const) : ("out" as const),
              kind: c.entity_type === "contract" || c.entity_type === "protocol" ? ("app" as const) : ("person" as const),
            },
          ];
        });
      return people.length > 0 ? [{ type: "people", people }] : [];
    }

    case "compare_periods": {
      const out = obj(obj(data.metrics).outflow);
      const current = num(out.current);
      const previous = num(out.previous);
      if (current === null || previous === null) return [];
      const windows = obj(data.comparison);
      const diff = current - previous;
      return [
        {
          type: "comparison",
          current: { label: periodInWords(windows.current_period), value: current },
          previous: { label: periodInWords(windows.previous_period), value: previous },
          sentence: Math.abs(diff) < 0.01 ? "Sent the same in both." : `Sent ${formatMoney(Math.abs(diff))} ${diff > 0 ? "more" : "less"}.`,
        },
      ];
    }

    case "get_spending_breakdown":
    case "get_token_breakdown":
    case "get_token_balances": {
      const rows = (card.tool === "get_spending_breakdown" ? list(data.breakdown) : list(data.tokens))
        .map((r) => {
          const raw = str(r.label) ?? str(r.symbol) ?? "Other";
          const value =
            num(r.amount_usd) ?? num(r.value_usd) ?? num(r.balance_usd) ?? num(r.total_volume_usd) ?? num(r.sent_usd) ?? num(r.received_usd) ?? 0;
          const address = ADDRESS.test(raw) ? raw : undefined;
          return { label: address ? "" : (PLAIN_LABELS[raw] ?? raw), address, value };
        })
        .filter((r) => r.value > 0)
        .sort((x, y) => y.value - x.value)
        .slice(0, 5);
      if (rows.length === 0) return [];
      const holding = card.tool === "get_token_balances";
      return [
        {
          type: "breakdown",
          title: holding ? "What you hold" : card.tool === "get_spending_breakdown" ? `Sent, ${periodInWords(data.period)}` : `Moved, ${periodInWords(data.period)}`,
          total: num(data.total_value_usd) ?? num(data.total_spending_usd),
          rows,
        },
      ];
    }

    case "get_network_fees": {
      const total = num(data.total_usd);
      const transactions = num(data.transactions);
      if (total === null || !transactions) return [];
      return [
        {
          type: "fees",
          period: periodInWords(data.period),
          total,
          transactions,
          average: num(data.average_usd) ?? 0,
          percentOfSent: num(data.percent_of_money_sent),
        },
      ];
    }

    case "find_payments": {
      const items = list(data.payments).flatMap((p) => {
        const address = str(p.with);
        const at = str(p.at);
        const amount = num(p.amount);
        if (!address || !at || amount === null) return [];
        return [
          {
            direction: p.direction === "in" ? ("in" as const) : ("out" as const),
            usd: num(p.usd),
            amount,
            token: str(p.token) ?? "",
            address,
            name: str(p.with_name) ?? null,
            at,
            swap: p.part_of_swap === true,
            hash: str(p.transaction_hash),
            feeUsd: num(p.network_fee_usd),
          },
        ];
      });
      return items.length > 0 ? [{ type: "payments", wallet: str(data.wallet_address), items }] : [];
    }

    case "find_recurring_payments": {
      const items = list(data.recurring).flatMap((r) => {
        const address = str(r.address);
        const usd = num(r.typical_usd);
        if (!address || usd === null) return [];
        return [
          {
            direction: r.direction === "in" ? ("in" as const) : ("out" as const),
            address,
            name: str(r.name) ?? null,
            usd,
            sameAmount: r.same_amount === true,
            rhythm: str(r.rhythm) ?? "",
            next: str(r.next_expected) ?? null,
          },
        ];
      });
      return items.length > 0 ? [{ type: "recurring", items }] : [];
    }

    case "get_year_review": {
      const wallet = str(data.wallet_address);
      const year = num(data.year);
      const payments = num(data.payments);
      if (!wallet || !ADDRESS.test(wallet) || year === null || !payments) return [];
      const month = str(obj(data.busiest_month).month);
      return [
        {
          type: "wrapped",
          wallet,
          year,
          personality: str(obj(data.personality).name) ?? null,
          payments,
          activeDays: num(data.active_days) ?? 0,
          month: month ? new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }) : null,
          token: str(obj(data.favourite_token).token) ?? null,
        },
      ];
    }

    case "get_monthly_history": {
      const months = list(data.months);
      const bars = months.map((m, i) => ({
        label: new Date(`${str(m.month) ?? "2026-01"}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
        value: num(m.out_usd) ?? 0,
        highlight: i === months.length - 1,
      }));
      return bars.some((b) => b.value > 0) ? [{ type: "bar_chart", title: "Sent each month", bars }] : [];
    }

    default:
      return [];
  }
}

const PLAIN_LABELS: Record<string, string> = {
  "Transfers to wallets": "People",
  "Contract interactions": "Apps",
  "Protocol interactions": "Apps we know",
  Unknown: "Not sure",
  cUSD: "USDm",
};

const OFFLINE_MESSAGE = "I couldn't get that answer. Check your connection and try again.";

async function* streamChat(body: unknown, labels: Record<string, string>, signal: AbortSignal): AsyncIterable<IrisEvent> {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: await signedHeaders(),
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as ChatErrorResponse | null;
      yield { kind: "error", message: json?.error?.message ?? OFFLINE_MESSAGE, code: json?.error?.code };
      return;
    }
    let finished = false;
    for await (const ev of readNdjson<ChatStreamEvent>(res)) {
      switch (ev.kind) {
        case "card":
          for (const block of mapResultCardToBlocks(ev.card, labels)) yield { kind: "block", block };
          break;
        case "statement":
          yield { kind: "block", block: { type: "statement", walletAddress: ev.walletAddress, period: ev.period, format: ev.format } };
          break;
        case "error":
          finished = true;
          yield { kind: "error", message: ev.message };
          break;
        case "done":
          finished = true;
          yield ev;
          break;
        default:
          yield ev;
      }
    }
    if (!finished) yield { kind: "error", message: OFFLINE_MESSAGE };
  } catch {
    if (!signal.aborted) yield { kind: "error", message: OFFLINE_MESSAGE };
  }
}

/** The single function the chat calls for an answer. */
export function askIris(history: IrisChatMessage[], context: IrisContext, signal: AbortSignal): AsyncIterable<IrisEvent> {
  const messages = history
    .filter((m) => !m.error && !m.isGreeting && m.text.trim().length > 0)
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.text }));
  return streamChat({ messages, walletAddress: context.walletAddress || undefined, chatId: context.chatId, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }, context.labels, signal);
}
