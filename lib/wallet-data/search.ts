// Finds payments the way people describe them: "the 50 USDC I sent in November", "my biggest one this month".
import { tiny } from "@/lib/wallet-data/insights";
import type { Ledger, Payment } from "@/lib/wallet-data/ledger";
import type { Period } from "@/lib/wallet-data/period";

export interface PaymentQuery {
  direction?: "in" | "out";
  token?: string;
  /** In the token, or in dollars when no token is given. */
  amount?: number;
  with?: string;
  order: "newest" | "largest";
  limit: number;
}

export interface PaymentMatches {
  /** "close": nothing had that exact amount, so these are the nearest. */
  match: "exact" | "close" | "none";
  total: number;
  /** Payments under a cent that were skipped. */
  tinySkipped: number;
  payments: Payment[];
}

/** cUSD was renamed USDm, and USDT is written several ways. */
export function normalizeToken(raw: string): string {
  const t = raw.trim().toUpperCase().replace(/₮/g, "T");
  return t === "CUSD" ? "USDM" : t;
}

const sizeOf = (p: Payment, q: PaymentQuery) => (q.token ? p.amount : (p.usd ?? p.amount));

export function searchPayments(ledger: Ledger, period: Period, q: PaymentQuery): PaymentMatches {
  const token = q.token ? normalizeToken(q.token) : null;
  const other = q.with?.toLowerCase();
  // Someone asking for their last payment does not mean an automatic payout of a thousandth of a dollar.
  const skipTiny = q.amount === undefined && !other;
  const fits = ledger.payments.filter(
    (p) =>
      p.at >= period.from &&
      p.at <= period.to &&
      (!q.direction || p.direction === q.direction) &&
      (!token || normalizeToken(p.token) === token) &&
      (!other || p.other === other) &&
      // Unpriced tokens can be named anything and sent in any number, so they never rank as someone's biggest payment.
      (q.order !== "largest" || token !== null || p.usd !== null),
  );
  const pool = skipTiny ? fits.filter((p) => !tiny(p)) : fits;
  const sort = (xs: Payment[]) => (q.order === "largest" ? [...xs].sort((a, b) => sizeOf(b, q) - sizeOf(a, q)) : xs);
  const result = (match: PaymentMatches["match"], xs: Payment[]): PaymentMatches => ({ match, total: xs.length, tinySkipped: fits.length - pool.length, payments: xs.slice(0, q.limit) });

  if (q.amount === undefined) return result(pool.length ? "exact" : "none", sort(pool));

  const want = q.amount;
  // People round: "50" should find 49.99, and "12.5" should find 12.50.
  const exact = pool.filter((p) => Math.abs(sizeOf(p, q) - want) <= Math.max(0.01, want * 0.005));
  if (exact.length) return result("exact", sort(exact));
  const close = pool
    .filter((p) => Math.abs(sizeOf(p, q) - want) <= want * 0.15)
    .sort((a, b) => Math.abs(sizeOf(a, q) - want) - Math.abs(sizeOf(b, q) - want));
  return result(close.length ? "close" : "none", close.slice(0, 3));
}
