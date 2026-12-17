// What the public recap card says, packed into its own link. Nothing is stored, and there is never an address in it.
import { busiestMonth } from "@/lib/iris/recap/eye";
import { MONTHS, RECAP_YEAR, WEEKDAYS } from "@/lib/iris/recap/story";
import { isRecord } from "@/lib/utils";
import type { YearReview } from "@/lib/wallet-data/insights";

const PEOPLE = ["The Night Owl", "The Sprinkler", "The Loyal One", "The Keeper", "The Connector", "The Steady Hand", ...WEEKDAYS.map((d) => `The ${d} Regular`)];
const TOKENS = ["USDT", "USDC", "USDm", "USAT", "CELO"];
export const CARD_YEAR = RECAP_YEAR;

export interface RecapCard {
  personality: string | null;
  payments: number;
  activeDays: number;
  month: string | null;
  token: string | null;
  /** How busy each month was, 0 to 9. Enough for the picture, too little to find a wallet with. */
  levels: number[];
  /** In cents. Only when the person switched amounts on. */
  amounts: { in: number; out: number } | null;
}

export function cardOf(y: YearReview, showAmounts: boolean): RecapCard {
  const most = Math.max(...y.monthPayments, 1);
  const month = busiestMonth(y);
  const token = y.tokens[0]?.token;
  return {
    personality: y.personality && PEOPLE.includes(y.personality.name) ? y.personality.name : null,
    payments: y.payments,
    activeDays: y.activeDays,
    month: month === null ? null : MONTHS[month],
    token: token && TOKENS.includes(token) ? token : null,
    levels: y.monthPayments.map((c) => Math.round((c / most) * 9)),
    amounts: showAmounts ? { in: Math.round(y.received * 100), out: Math.round(y.sent * 100) } : null,
  };
}

const index = (list: string[], value: string | null) => (value === null ? -1 : list.indexOf(value));

export function packCard(c: RecapCard): string {
  const parts = [index(PEOPLE, c.personality), c.payments, c.activeDays, index(MONTHS, c.month), index(TOKENS, c.token), c.levels.join(""), ...(c.amounts ? [c.amounts.in, c.amounts.out] : [])];
  return parts.join("_");
}

/** Null for anything that packCard could not have made. Links can be typed by hand, so only known words and plain numbers get through. */
export function unpackCard(raw: string): RecapCard | null {
  const parts = raw.split("_");
  if ((parts.length !== 6 && parts.length !== 8) || !/^\d{12}$/.test(parts[5])) return null;
  const n = parts.map((p, i) => (i === 5 ? 0 : /^-?\d{1,12}$/.test(p) ? Number(p) : NaN));
  if (n.some((v, i) => Number.isNaN(v) || v < (i === 0 || i === 3 || i === 4 ? -1 : 0)) || n[2] > 366) return null;
  return {
    personality: PEOPLE[n[0]] ?? null,
    payments: n[1],
    activeDays: n[2],
    month: MONTHS[n[3]] ?? null,
    token: TOKENS[n[4]] ?? null,
    levels: [...parts[5]].map(Number),
    amounts: parts.length === 8 ? { in: n[6], out: n[7] } : null,
  };
}

/** Whether an answer holds everything the recap needs. An agent that was not updated yet leaves the new parts out. */
export const isWholeReview = (v: unknown): v is YearReview => isRecord(v) && Array.isArray(v.days) && Array.isArray(v.tokens) && Array.isArray(v.monthPayments);
