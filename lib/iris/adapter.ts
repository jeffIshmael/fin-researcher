import type { ChatErrorResponse, ChatSuccessResponse, ResultCardData } from "@/lib/types";
import type { IrisBlock, IrisChatMessage, IrisContext, IrisEvent } from "@/lib/iris/types";
import { isRecord } from "@/lib/utils";

export function isWrappedWindowOpen(now = new Date()): boolean {
  const start = new Date("2026-12-01T00:00:00Z");
  const end = new Date("2027-01-31T23:59:59Z");
  return now >= start && now <= end;
}

export function computeWeatherHeadline(currentOutflow: number, previousOutflow: number): string {
  if (previousOutflow <= 0) return currentOutflow > 0 ? "Busy week." : "Quiet week.";
  const ratio = (currentOutflow - previousOutflow) / previousOutflow;
  if (ratio < -0.2) return "Quiet week.";
  if (ratio <= 0.2) return "Steady week.";
  if (ratio > 1.0) return "Big week.";
  return "Busy week.";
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
  return "New contact";
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/**
 * Maps existing Onfra MCP tool result cards into IrisBlocks.
 * Falls back cleanly when fields are absent.
 */
export function mapResultCardToBlocks(card: ResultCardData, labels: Record<string, string>, currency: string): IrisBlock[] {
  const data = card.data;
  if (!isRecord(data)) return [];

  if (card.tool === "get_cash_flow_summary" || card.tool === "analyze_wallet") {
    const received = num(data.total_inflow) ?? num(data.received) ?? num(data.inflow);
    const sent = num(data.total_outflow) ?? num(data.sent) ?? num(data.outflow);
    const net = num(data.net_flow) ?? num(data.net) ?? (received !== null && sent !== null ? received - sent : null);
    const tiles: { label: string; value: number; currency: string; tone?: "in" | "out" | "neutral" }[] = [];
    if (received !== null) tiles.push({ label: "Received", value: received, currency, tone: "in" });
    if (sent !== null) tiles.push({ label: "Sent", value: sent, currency, tone: "out" });
    if (net !== null) tiles.push({ label: "Net", value: net, currency, tone: "neutral" });
    if (tiles.length > 0) return [{ type: "stat_tiles", tiles }];
  }

  if (card.tool === "get_dominant_counterparties") {
    const rawList = Array.isArray(data.counterparties)
      ? data.counterparties
      : Array.isArray(data.top_counterparties)
        ? data.top_counterparties
        : [];
    const people = rawList
      .filter(isRecord)
      .slice(0, 5)
      .map((item) => {
        const addr = typeof item.address === "string" ? item.address : typeof item.counterparty === "string" ? item.counterparty : "";
        const label = typeof item.label === "string" ? item.label : typeof item.name === "string" ? item.name : undefined;
        const volume = num(item.total_volume) ?? num(item.volume) ?? num(item.amount) ?? 0;
        const dirRaw = typeof item.direction === "string" ? item.direction.toLowerCase() : "out";
        const direction: "in" | "out" | "both" = dirRaw === "in" ? "in" : dirRaw === "both" ? "both" : "out";
        return {
          address: addr || "0x0000000000000000000000000000000000000000",
          label: labels[addr.toLowerCase()] ?? label,
          volume,
          direction,
        };
      });
    if (people.length > 0) return [{ type: "people", people }];
  }

  if (card.tool === "compare_periods") {
    const cur = num(data.current_total) ?? num(data.current) ?? null;
    const prev = num(data.previous_total) ?? num(data.previous) ?? null;
    if (cur !== null && prev !== null) {
      const diff = cur - prev;
      const sentence =
        diff === 0
          ? "About the same as last month."
          : diff > 0
            ? `You sent ${formatMoney(diff, currency)} more than last month.`
            : `You sent ${formatMoney(Math.abs(diff), currency)} less than last month.`;
      return [
        {
          type: "comparison",
          current: { label: "This month", value: cur },
          previous: { label: "Last month", value: prev },
          sentence,
        },
      ];
    }
  }

  if (card.tool === "get_spending_breakdown" || card.tool === "get_token_breakdown") {
    const items = Array.isArray(data.breakdown)
      ? data.breakdown
      : Array.isArray(data.categories)
        ? data.categories
        : Array.isArray(data.tokens)
          ? data.tokens
          : [];
    const bars = items
      .filter(isRecord)
      .slice(0, 6)
      .map((item, idx) => ({
        label: String(item.label ?? item.category ?? item.symbol ?? item.name ?? `Item ${idx + 1}`).slice(0, 12),
        value: num(item.amount) ?? num(item.volume) ?? num(item.value) ?? num(item.pct) ?? 0,
        highlight: idx === 0,
      }))
      .filter((b) => b.value > 0);
    if (bars.length > 0) {
      return [{ type: "bar_chart", title: card.title, bars }];
    }
  }

  if (card.tool === "generate_transaction_statement") {
    const url = typeof data.url === "string" ? data.url : typeof data.ipfs_url === "string" ? data.ipfs_url : "#";
    const format = data.format === "csv" ? "csv" : "pdf";
    return [{ type: "statement", url, period: "Last 30 days", format }];
  }

  return [];
}

/**
 * The single function the chat UI calls.
 * Wraps the existing POST /api/chat route (which talks to the Onfra MCP endpoint) without altering it.
 * Does not fake streaming: emits the full text response as a single token event when /api/chat resolves.
 */
export async function* askIris(
  history: IrisChatMessage[],
  context: IrisContext,
  signal: AbortSignal,
): AsyncIterable<IrisEvent> {
  // TODO(backend): Pass context.labels and context.currency once /api/chat accepts structured context.
  const apiMessages = history
    .filter((m) => !m.error && !m.isGreeting && m.text.trim().length > 0)
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.text }));

  let res: Response;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: apiMessages }),
      signal,
    });
  } catch (e) {
    if (signal.aborted) return;
    yield {
      kind: "error",
      message: e instanceof Error && e.message ? e.message : "I couldn't get that answer. Check your connection and try again.",
    };
    return;
  }

  let json: ChatSuccessResponse | ChatErrorResponse | null = null;
  try {
    json = (await res.json()) as ChatSuccessResponse | ChatErrorResponse;
  } catch {
    /* non-JSON response */
  }

  if (signal.aborted) return;

  if (!json) {
    yield { kind: "error", message: "I couldn't get that answer. Check your connection and try again." };
    return;
  }

  if ("error" in json) {
    yield { kind: "error", message: json.error.message || "I couldn't get that answer. Check your connection and try again." };
    return;
  }

  // Real response arrived: emit as a single token event (no fake streaming).
  if (json.message) {
    yield { kind: "token", text: json.message };
  }

  if (Array.isArray(json.cards)) {
    for (const card of json.cards) {
      const blocks = mapResultCardToBlocks(card, context.labels, context.currency);
      for (const block of blocks) {
        yield { kind: "block", block };
      }
    }
  }

  yield { kind: "done" };
}

