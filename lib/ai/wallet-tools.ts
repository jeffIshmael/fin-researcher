// Questions OnFRA has no tool for yet. They run here, next to OnFRA's MCP tools, and the model picks between them.
// When the new OnFRA agent has these tools, delete this file and move lib/wallet-data with it.
import type OpenAI from "openai";
import type { Emit, Outcome } from "@/lib/ai/agent";
import { errorMessage } from "@/lib/utils";
import { findRecurring, monthlyHistory, summarizeFees } from "@/lib/wallet-data/insights";
import { loadLedger } from "@/lib/wallet-data/ledger";
import { parsePeriod } from "@/lib/wallet-data/period";

const DAY = 86_400_000;
const wallet = { type: "string", pattern: "^0x[0-9a-fA-F]{40}$", description: "Full wallet address" };
const period = { type: "string", description: "30d, 1y, all, 2026 (a year), 2026-11 (a month) or 2026-11-01/2026-11-30" };

function define(name: string, description: string, properties: Record<string, unknown>): OpenAI.Chat.Completions.ChatCompletionTool {
  return {
    type: "function",
    function: { name, description, parameters: { type: "object", properties: { wallet_address: wallet, ...properties }, required: ["wallet_address"] } },
  };
}

export const WALLET_TOOLS = [
  define("get_recent_payments", "The newest payments in or out, live, with person, amount, token and time (UTC).", {
    limit: { type: "integer", minimum: 1, maximum: 10, description: "Default 5" },
    direction: { type: "string", enum: ["in", "out", "any"] },
    with_address: { type: "string", description: "Only payments with this other wallet" },
  }),
  define("get_network_fees", "Network fees this wallet paid in a period: total, average, highest, and share of money sent.", { period }),
  define("find_recurring_payments", "Payments to or from the same person or app that repeat at a steady pace over the last year, with the next expected date.", {}),
  define("get_monthly_history", "Money in and out for each recent month, and a typical month's spending.", {
    months: { type: "integer", minimum: 2, maximum: 12, description: "Default 6" },
  }),
  define("prepare_statement", "Offers a downloadable statement of every payment in a period, as PDF or CSV.", {
    period,
    format: { type: "string", enum: ["pdf", "csv"] },
  }),
];

const NAMES = new Set(WALLET_TOOLS.map((t) => (t.type === "function" ? t.function.name : "")));
export const isWalletTool = (name: string) => NAMES.has(name);

const int = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;

export async function runWalletTool(name: string, args: Record<string, unknown>, emit: Emit): Promise<Outcome> {
  const address = typeof args.wallet_address === "string" ? args.wallet_address : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return { ok: false, error: "wallet_address must be a full address." };
  const rawPeriod = typeof args.period === "string" ? args.period : "30d";
  const range = parsePeriod(rawPeriod);
  if (!range) return { ok: false, error: "That period was not understood. Use 30d, 1y, all, 2026, 2026-11 or 2026-11-01/2026-11-30." };
  const note = (complete: boolean) => (complete ? {} : { incomplete: "This wallet is very busy, so only its most recent activity was read." });

  try {
    switch (name) {
      case "prepare_statement": {
        const format = args.format === "csv" ? "csv" : "pdf";
        emit({ kind: "statement", walletAddress: address, period: rawPeriod, format });
        return { ok: true, data: { offered: true, period: rawPeriod } };
      }
      case "get_recent_payments": {
        const limit = int(args.limit, 1, 10, 5);
        const other = typeof args.with_address === "string" ? args.with_address.toLowerCase() : "";
        const match = (l: Awaited<ReturnType<typeof loadLedger>>) =>
          l.payments.filter((p) => (args.direction === "in" || args.direction === "out" ? p.direction === args.direction : true) && (!other || p.other === other));
        // Most answers are in the last month. Look further back only when they are not.
        let ledger = await loadLedger(address, Date.now() - 30 * DAY);
        if (match(ledger).length < limit) ledger = await loadLedger(address, Date.now() - 365 * DAY);
        return {
          ok: true,
          data: {
            wallet_address: address,
            checked_at: new Date().toISOString(),
            payments: match(ledger)
              .slice(0, limit)
              .map((p) => ({
                direction: p.direction,
                usd: p.usd === null ? null : Math.round(p.usd * 100) / 100,
                amount: p.amount,
                token: p.token,
                with: p.other,
                with_name: p.otherName,
                is_app: p.otherIsApp,
                at: new Date(p.at).toISOString(),
                part_of_swap: p.swap,
              })),
            ...note(ledger.complete),
          },
        };
      }
      case "get_network_fees": {
        const ledger = await loadLedger(address, range.from);
        return { ok: true, data: { wallet_address: address, period: rawPeriod, ...summarizeFees(ledger, range), ...note(ledger.complete) } };
      }
      case "find_recurring_payments": {
        const ledger = await loadLedger(address, Date.now() - 365 * DAY);
        return { ok: true, data: { wallet_address: address, looked_back: "1 year", recurring: findRecurring(ledger), ...note(ledger.complete) } };
      }
      case "get_monthly_history": {
        const months = int(args.months, 2, 12, 6);
        const ledger = await loadLedger(address, Date.now() - (months + 1) * 31 * DAY);
        return { ok: true, data: { wallet_address: address, ...monthlyHistory(ledger, months), ...note(ledger.complete) } };
      }
      default:
        return { ok: false, error: `Unknown tool ${name}` };
    }
  } catch (e) {
    console.error(`[wallet-tools] ${name} failed:`, errorMessage(e));
    return { ok: false, error: "The public explorer did not answer, so this could not be checked just now." };
  }
}
