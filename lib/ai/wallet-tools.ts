// Questions OnFRA has no tool for yet. They run here, next to OnFRA's MCP tools, and the model picks between them.
// When the new OnFRA agent has these tools, delete this file and move lib/wallet-data with it.
import type OpenAI from "openai";
import type { Emit, Outcome } from "@/lib/ai/agent";
import { errorMessage } from "@/lib/utils";
import { findRecurring, monthlyHistory, reviewYear, summarizeFees, yearFacts } from "@/lib/wallet-data/insights";
import { loadLedger } from "@/lib/wallet-data/ledger";
import { parsePeriod } from "@/lib/wallet-data/period";
import { searchPayments, type PaymentQuery } from "@/lib/wallet-data/search";

const DAY = 86_400_000;
const wallet = { type: "string", pattern: "^0x[0-9a-fA-F]{40}$", description: "Full wallet address" };
const period = { type: "string", description: "30d, 1y, all, 2026 (a year), 2026-11 (a month) or 2026-11-01/2026-11-30" };

function define(name: string, description: string, properties: Record<string, unknown>): OpenAI.Responses.FunctionTool {
  return {
    type: "function",
    name,
    description,
    parameters: { type: "object", properties: { wallet_address: wallet, ...properties }, required: ["wallet_address"] },
    strict: false,
  };
}

export const WALLET_TOOLS = [
  define(
    "find_payments",
    "Finds payments from a description: by amount, token, sent or received, date, person, or biggest first. With no filters it returns the newest. Live.",
    {
      amount: { type: "number", exclusiveMinimum: 0, description: "The amount they remember, in the token, or in US dollars when no token is named" },
      token: { type: "string", description: "USDT, USDC, USDm, USAT, CELO or another symbol" },
      direction: { type: "string", enum: ["in", "out", "any"], description: "in = received, out = sent" },
      with_address: { type: "string", description: "Only payments with this other wallet" },
      period,
      order: { type: "string", enum: ["newest", "largest"] },
      limit: { type: "integer", minimum: 1, maximum: 10, description: "1 when they want one payment. Default 5" },
    },
  ),
  define("get_network_fees", "Network fees this wallet paid in a period: total, average, highest, and share of money sent.", { period }),
  define("find_recurring_payments", "Payments to or from the same person or app that repeat at a steady pace over the last year, with the next expected date.", {}),
  define("get_monthly_history", "Money in and out for each recent month, and what is typical for a month, in and out.", {
    months: { type: "integer", minimum: 2, maximum: 12, description: "Default 6" },
  }),
  define("get_year_review", "The Wrapped, recap or year in review of any wallet. The app shows the full story under the answer.", {
    year: { type: "integer", minimum: 2020, maximum: 2100, description: "The current year when none was named" },
  }),
  define("prepare_statement", "Offers a downloadable statement of every payment in a period, as PDF or CSV.", {
    period,
    format: { type: "string", enum: ["pdf", "csv"] },
  }),
];

const NAMES = new Set(WALLET_TOOLS.map((t) => t.name));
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
      case "find_payments": {
        const given = typeof args.period === "string";
        const query: PaymentQuery = {
          direction: args.direction === "in" || args.direction === "out" ? args.direction : undefined,
          token: typeof args.token === "string" && args.token.trim() ? args.token : undefined,
          amount: typeof args.amount === "number" && args.amount > 0 ? args.amount : undefined,
          with: typeof args.with_address === "string" ? args.with_address : undefined,
          order: args.order === "largest" ? "largest" : "newest",
          limit: int(args.limit, 1, 10, 5),
        };
        const now = Date.now();
        const look = async (from: number, to: number) => {
          const ledger = await loadLedger(address, from);
          return { ledger, found: searchPayments(ledger, { from, to }, query) };
        };
        // "The newest few" is nearly always in the last month. Anything else searches the year, then everything.
        const plain = query.order === "newest" && query.amount === undefined;
        let searched = given ? rawPeriod : plain ? "30d" : "1y";
        let { ledger, found } = given ? await look(range.from, range.to) : await look(now - (plain ? 30 : 365) * DAY, now);
        if (!given && plain && found.total < query.limit) {
          searched = "1y";
          ({ ledger, found } = await look(now - 365 * DAY, now));
        }
        if (!given && found.match !== "exact") {
          searched = "all";
          ({ ledger, found } = await look(0, now));
        }
        const fees = new Map(ledger.fees.map((f) => [f.hash, f.usd]));
        return {
          ok: true,
          data: {
            wallet_address: address,
            checked_at: new Date().toISOString(),
            searched,
            match: found.match,
            total_matches: found.total,
            payments: found.payments.map((p) => ({
              direction: p.direction,
              usd: p.usd === null ? null : Math.round(p.usd * 100) / 100,
              amount: p.amount,
              token: p.token,
              with: p.other,
              with_name: p.otherName,
              is_app: p.otherIsApp,
              at: new Date(p.at).toISOString(),
              part_of_swap: p.swap,
              network_fee_usd: fees.get(p.hash) ?? null,
              transaction_hash: p.hash,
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
      case "get_year_review": {
        const year = int(args.year, 2020, new Date().getUTCFullYear(), new Date().getUTCFullYear());
        const ledger = await loadLedger(address, Date.UTC(year, 0, 1) - DAY);
        return { ok: true, data: { wallet_address: address, ...yearFacts(reviewYear(ledger, year, "UTC")), ...note(ledger.complete) } };
      }
      default:
        return { ok: false, error: `Unknown tool ${name}` };
    }
  } catch (e) {
    console.error(`[wallet-tools] ${name} failed:`, errorMessage(e));
    return { ok: false, error: "The public explorer did not answer, so this could not be checked just now." };
  }
}
