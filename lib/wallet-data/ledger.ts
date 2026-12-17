// Reads a wallet's payments and network fees from Celo's public explorer (Blockscout v2).
// Self-contained on purpose: this folder is meant to move into the new OnFRA agent as its data layer.
//
// Money rules match OnFRA's current tools, so both always agree:
// Plain CELO payments are included: the explorer lists them as transfers of the CELO token.
// USDT, USDC, USDm and USAT are $1; CELO uses today's price; any other token is listed but not added to totals;
// swaps and transfers to yourself are not money in or out.
import { isRecord } from "@/lib/utils";

export const DOLLARS: Record<string, string> = {
  "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e": "USDT",
  "0xceba9300f2b948710d2653dd7b07f33a8b32118c": "USDC",
  "0x765de816845861e75a25fca122bb6898b8b1282a": "USDm",
  "0xd2ab3c9a02dbbab236bfec45d1d755df4267f771": "USAT",
};
export const CELO = "0x471ece3750da237f93b8e339c536989b8978a438";
/**
 * Celo's own helper for fees paid in a stablecoin. It takes a deposit before each transaction and gives back what was
 * not used, so it shows up as a payment out and a payment in. It is never a person.
 */
const FEE_HELPER = "0x000000000000000000000000000000000ce106a5";
/** Where network fees go. A transfer to one of these is a fee, not a payment to a person. */
const FEE_ADDRESSES = new Set([
  "0xcd437749e43a154c07f3553504c68fbfd56b8778",
  "0x4200000000000000000000000000000000000011",
  "0x0000000000000000000000000000000000000000",
]);

export const EXPLORER = (process.env.BLOCKSCOUT_URL ?? "https://celo.blockscout.com").replace(/\/$/, "");
/** Whether a transfer is part of paying a network fee rather than a payment. */
export function isFeeMove(other: string, usd: number | null, feeUsd: number | null): boolean {
  return other === FEE_HELPER || (FEE_ADDRESSES.has(other) && feeUsd !== null && usd !== null && usd <= feeUsd * 1.5);
}

/** 50 rows per page. Stops very busy wallets from running forever; the result is then marked incomplete. */
const MAX_PAGES = 24;
const TIME_BUDGET_MS = 25_000;
const CACHE_MS = 3 * 60_000;

export interface Payment {
  hash: string;
  at: number;
  direction: "in" | "out";
  token: string;
  amount: number;
  /** Null when the token has no trusted price. */
  usd: number | null;
  other: string;
  otherName: string | null;
  otherIsApp: boolean;
  swap: boolean;
}

export interface Fee {
  hash: string;
  at: number;
  usd: number | null;
  failed: boolean;
}

export interface Ledger {
  wallet: string;
  /** Newest first. */
  payments: Payment[];
  fees: Fee[];
  /** False when older activity exists that was not read. */
  complete: boolean;
}

export const obj = (v: unknown): Record<string, unknown> => (isRecord(v) ? v : {});
export const text = (v: unknown) => (typeof v === "string" ? v : "");
export const lower = (v: unknown) => text(v).toLowerCase();
export const num = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
export function units(raw: unknown, decimals: number): number {
  try {
    const v = BigInt(text(raw) || "0");
    const base = BigInt(10) ** BigInt(decimals);
    return Number(v / base) + Number(v % base) / Number(base);
  } catch {
    return 0;
  }
}

interface Pages {
  items: Record<string, unknown>[];
  complete: boolean;
}

async function fetchPages(path: string, since: number, deadline: number): Promise<Pages> {
  const items: Record<string, unknown>[] = [];
  let cursor = "";
  for (let page = 0; page < MAX_PAGES; page++) {
    if (Date.now() > deadline) return { items, complete: false };
    const res = await fetch(`${EXPLORER}/api/v2/${path}${cursor}`, { signal: AbortSignal.timeout(12_000), cache: "no-store" });
    // A wallet the explorer has never seen is a real, empty answer. Anything else is a failure, not an empty wallet.
    if (res.status === 404 && page === 0) return { items, complete: true };
    if (!res.ok) {
      if (page > 0) return { items, complete: false };
      throw new Error(`Explorer answered ${res.status}`);
    }
    const body = obj(await res.json());
    const batch = Array.isArray(body.items) ? body.items.filter(isRecord) : [];
    items.push(...batch);
    const oldest = batch.length ? Date.parse(text(batch[batch.length - 1].timestamp)) : 0;
    if (!isRecord(body.next_page_params) || oldest < since) return { items, complete: true };
    cursor = `${path.includes("?") ? "&" : "?"}${new URLSearchParams(
      Object.entries(body.next_page_params).flatMap(([k, v]) => (v === null || v === undefined ? [] : [[k, String(v)]])),
    )}`;
  }
  return { items, complete: false };
}

function toFees(rows: Record<string, unknown>[], wallet: string, since: number): Map<string, Fee> {
  const fees = new Map<string, Fee>();
  for (const tx of rows) {
    const at = Date.parse(text(tx.timestamp));
    if (lower(obj(tx.from).hash) !== wallet || !(at >= since)) continue;
    const gasToken = obj(tx.celo).gas_token;
    // Fees paid in a stablecoin are reported with the gas token's own decimals (18, even for USDT).
    const usd = isRecord(gasToken)
      ? units(obj(tx.fee).value, num(gasToken.decimals) ?? 18)
      : (() => {
          const rate = num(tx.exchange_rate);
          return rate === null ? null : units(obj(tx.fee).value, 18) * rate;
        })();
    fees.set(text(tx.hash), { hash: text(tx.hash), at, usd, failed: text(tx.status) === "error" });
  }
  return fees;
}

function toPayments(rows: Record<string, unknown>[], wallet: string, since: number, fees: Map<string, Fee>): Payment[] {
  const seen = new Set<string>();
  const payments: Payment[] = [];
  for (const row of rows) {
    const at = Date.parse(text(row.timestamp));
    const from = lower(obj(row.from).hash);
    const to = lower(obj(row.to).hash);
    if (!(at >= since) || from === to || (from !== wallet && to !== wallet)) continue;
    const hash = text(row.transaction_hash);
    const key = `${hash}:${String(row.log_index)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const out = from === wallet;
    const otherSide = obj(out ? row.to : row.from);
    const other = out ? to : from;
    const token = obj(row.token);
    const address = lower(token.address_hash) || lower(token.address);
    const total = obj(row.total);
    const amount = units(total.value, num(total.decimals) ?? num(token.decimals) ?? 18);
    if (amount <= 0) continue;
    const dollar = DOLLARS[address];
    const rate = address === CELO ? num(token.exchange_rate) : null;
    const usd = dollar ? amount : rate === null ? null : amount * rate;

    if (isFeeMove(other, usd, fees.get(hash)?.usd ?? null)) continue;

    payments.push({
      hash,
      at,
      direction: out ? "out" : "in",
      token: dollar ?? (address === CELO ? "CELO" : text(token.symbol).slice(0, 12) || "Token"),
      amount,
      usd,
      other,
      otherName: text(otherSide.name) || null,
      // An ordinary account can carry delegated code (EIP-7702) and still be a person.
      otherIsApp: otherSide.is_contract === true && text(otherSide.proxy_type) !== "eip7702",
      swap: false,
    });
  }

  const byHash = new Map<string, Payment[]>();
  for (const p of payments) byHash.set(p.hash, [...(byHash.get(p.hash) ?? []), p]);
  for (const group of byHash.values()) {
    const outs = new Set(group.filter((p) => p.direction === "out").map((p) => p.token));
    if (outs.size && group.some((p) => p.direction === "in" && !outs.has(p.token))) for (const p of group) p.swap = true;
  }
  return payments.sort((a, b) => b.at - a.at);
}

const cache = new Map<string, { at: number; since: number; ledger: Promise<Ledger> }>();

export async function loadLedger(address: string, since: number): Promise<Ledger> {
  const wallet = address.toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(wallet)) throw new Error("Invalid wallet address");

  const hit = cache.get(wallet);
  if (hit && hit.since <= since && Date.now() - hit.at < CACHE_MS) {
    const l = await hit.ledger;
    return { ...l, payments: l.payments.filter((p) => p.at >= since), fees: l.fees.filter((f) => f.at >= since) };
  }

  const deadline = Date.now() + TIME_BUDGET_MS;
  const ledger = Promise.all([
    fetchPages(`addresses/${wallet}/token-transfers?type=ERC-20`, since, deadline),
    fetchPages(`addresses/${wallet}/transactions?filter=from`, since, deadline),
  ]).then(([transfers, txs]): Ledger => {
    const fees = toFees(txs.items, wallet, since);
    return {
      wallet,
      payments: toPayments(transfers.items, wallet, since, fees),
      fees: [...fees.values()].sort((a, b) => b.at - a.at),
      complete: transfers.complete && txs.complete,
    };
  });
  if (cache.size >= 300) cache.delete(cache.keys().next().value as string);
  cache.set(wallet, { at: Date.now(), since, ledger });
  ledger.catch(() => cache.delete(wallet));
  return ledger;
}
