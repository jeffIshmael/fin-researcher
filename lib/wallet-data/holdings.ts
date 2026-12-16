// What a wallet holds now. Same token rules as the ledger: only trusted tokens have a value.
import { CELO, DOLLARS, EXPLORER, lower, num, obj, text, units } from "@/lib/wallet-data/ledger";

export interface Holdings {
  /** Biggest first. */
  tokens: { token: string; amount: number; usd: number | null }[];
  /** Tokens with no trusted price. Many are spam, and some copy the names of real ones. */
  unknown: number;
}

export async function loadHoldings(address: string): Promise<Holdings> {
  const res = await fetch(`${EXPLORER}/api/v2/addresses/${address}/token-balances`, { signal: AbortSignal.timeout(12_000), cache: "no-store" });
  if (res.status === 404) return { tokens: [], unknown: 0 };
  if (!res.ok) throw new Error(`Explorer answered ${res.status}`);
  const body: unknown = await res.json();
  const tokens: Holdings["tokens"] = [];
  let unknown = 0;
  for (const row of Array.isArray(body) ? body.map(obj) : []) {
    const token = obj(row.token);
    if (token.type !== "ERC-20") continue;
    const contract = lower(token.address_hash);
    const dollar = DOLLARS[contract];
    const amount = units(row.value, num(token.decimals) ?? 18);
    if (amount <= 0) continue;
    if (!dollar && contract !== CELO) {
      if (text(token.symbol)) unknown++;
      continue;
    }
    const rate = dollar ? 1 : num(token.exchange_rate);
    tokens.push({ token: dollar ?? "CELO", amount, usd: rate === null ? null : amount * rate });
  }
  return { tokens: tokens.sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0)), unknown };
}
