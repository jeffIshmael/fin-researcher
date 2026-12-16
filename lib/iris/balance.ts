// What is left for questions. The real number lives on the server; this only asks for it.
import type { WalletScan } from "@/lib/iris/scan";
import { signedHeaders } from "@/lib/iris/session";
import type { PaymentOrder } from "@/lib/iris/pay";
import { isRecord } from "@/lib/utils";

/** Welcome balance by real activity in the last 90 days. The first matching row wins. The agent gives the same amounts. */
export const WELCOME_TIERS = [
  { usd: 1.0, minTx: 20, minActiveDays: 8, minAgeDays: 30 },
  { usd: 0.5, minTx: 5, minActiveDays: 3, minAgeDays: 7 },
  { usd: 0.25, minTx: 1, minActiveDays: 1, minAgeDays: 0 },
] as const;
/** New or empty wallets. */
export const STARTER_BALANCE_USD = 0.1;

export function welcomeBalanceFor(scan: Pick<WalletScan, "txCount" | "activeDays" | "walletAgeDays">): number {
  const tier = WELCOME_TIERS.find((t) => scan.txCount >= t.minTx && scan.activeDays >= t.minActiveDays && scan.walletAgeDays >= t.minAgeDays);
  return tier?.usd ?? STARTER_BALANCE_USD;
}

export interface AiBalance {
  usd: number;
  /** How to add money. Null while the server has no balances; questions are then free. */
  topUp: { to: string; smallestUsd: number; signed: boolean; /** Says which device a payment came from. */ mark?: string } | null;
  /** More money is there, but this device has not shown that the wallet is theirs. */
  locked: boolean;
}

/** Null when it could not be read. That is not the same as empty. */
export async function fetchBalance(walletAddress: string): Promise<AiBalance | null> {
  try {
    const res = await fetch("/api/balance", { method: "POST", headers: await signedHeaders(), body: JSON.stringify({ walletAddress }) });
    const body: unknown = await res.json();
    if (!res.ok || !isRecord(body)) return null;
    if (body.off === true) return { usd: STARTER_BALANCE_USD, topUp: null, locked: false };
    return typeof body.balanceUsd === "number" && isRecord(body.topUp) ? { usd: body.balanceUsd, topUp: body.topUp as unknown as AiBalance["topUp"], locked: body.locked === true } : null;
  } catch {
    return null;
  }
}

// A payment that was sent but not confirmed yet. Kept, so closing Iris at the wrong moment loses nothing.
const pendingKey = (wallet: string) => `iris_pending_topup:${wallet.toLowerCase()}`;
function remember(wallet: string, hash: string | null): void {
  try {
    if (hash) window.localStorage.setItem(pendingKey(wallet), hash);
    else window.localStorage.removeItem(pendingKey(wallet));
  } catch {
    /* the agent also looks for missing payments by itself */
  }
}
function remembered(wallet: string): string | null {
  try {
    return window.localStorage.getItem(pendingKey(wallet));
  } catch {
    return null;
  }
}

export type TopUpResult = { status: "added"; balanceUsd: number } | { status: "waiting" } | { status: "refused"; reason: string };

async function report(body: unknown): Promise<TopUpResult & { hash?: string }> {
  try {
    const res = await fetch("/api/topups", { method: "POST", headers: await signedHeaders(), body: JSON.stringify(body) });
    const r: unknown = await res.json();
    if (!isRecord(r)) return { status: "waiting" };
    const hash = typeof r.hash === "string" ? r.hash : undefined;
    if (r.status === "added" && typeof r.balanceUsd === "number") return { status: "added", balanceUsd: r.balanceUsd, hash };
    if (r.status === "refused") return { status: "refused", reason: typeof r.reason === "string" ? r.reason : "That payment could not be added." };
    return { status: "waiting", hash };
  } catch {
    return { status: "waiting" };
  }
}

/** Reports a payment and asks until Celo has confirmed it, for up to a minute. */
export async function confirmTopUp(walletAddress: string, order: PaymentOrder, tries = 25): Promise<TopUpResult> {
  let body: PaymentOrder | { hash: string } = order;
  if ("hash" in order) remember(walletAddress, order.hash);
  for (let i = 0; i < tries; i++) {
    const r = await report({ walletAddress, ...body });
    if (r.hash) remember(walletAddress, r.hash);
    if (r.status !== "waiting") {
      remember(walletAddress, null);
      return r;
    }
    // A signed payment is only sent once. Without a transaction to follow, the agent finds it later.
    const hash: string | undefined = r.hash ?? ("hash" in body ? body.hash : undefined);
    if (!hash) return r;
    body = { hash };
    await new Promise((go) => setTimeout(go, 2000));
  }
  return { status: "waiting" };
}

/** Finishes a payment left over from last time. Null when there is none, or it is still on its way. */
export async function finishPending(walletAddress: string): Promise<number | null> {
  const hash = remembered(walletAddress);
  if (!hash) return null;
  const r = await confirmTopUp(walletAddress, { hash }, 5);
  return r.status === "added" ? r.balanceUsd : null;
}
