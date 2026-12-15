// TODO(backend): Replace MockBalanceService with server-side balances. This one lives in the browser,
// so it is fine for building the experience but must not guard real money.
import type { WalletScan } from "@/lib/iris/scan";

/** Welcome balance by real activity in the last 90 days. The first matching row wins. */
export const WELCOME_TIERS = [
  { usd: 1.0, minTx: 20, minActiveDays: 8, minAgeDays: 30 },
  { usd: 0.5, minTx: 5, minActiveDays: 3, minAgeDays: 7 },
  { usd: 0.25, minTx: 1, minActiveDays: 1, minAgeDays: 0 },
] as const;
/** New or empty wallets, and wallets that could not be scanned yet. */
export const STARTER_BALANCE_USD = 0.1;

export function welcomeBalanceFor(scan: Pick<WalletScan, "txCount" | "activeDays" | "walletAgeDays">): number {
  const tier = WELCOME_TIERS.find(
    (t) => scan.txCount >= t.minTx && scan.activeDays >= t.minActiveDays && scan.walletAgeDays >= t.minAgeDays,
  );
  return tier?.usd ?? STARTER_BALANCE_USD;
}

export interface TopUpResult {
  topUpId: string;
  status: "confirming" | "succeeded" | "failed";
  newBalanceUsd: number;
  error?: string;
}

/** Balances belong to a wallet: connect another wallet and you see that wallet's balance. */
export interface BalanceService {
  getBalance(wallet: string): Promise<number>;
  /** Gives the welcome balance once per wallet and returns the current balance. */
  grantWelcome(wallet: string, amountUsd: number): Promise<number>;
  startTopUp(wallet: string, amountUsd: number): Promise<TopUpResult>;
}

const key = (wallet: string) => `iris_mock_balance_usd:${wallet.toLowerCase()}`;

function read(wallet: string): number | null {
  try {
    const raw = window.localStorage.getItem(key(wallet));
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

function write(wallet: string, val: number): void {
  try {
    window.localStorage.setItem(key(wallet), val.toFixed(2));
  } catch {
    /* storage unavailable */
  }
}

export class MockBalanceService implements BalanceService {
  async getBalance(wallet: string): Promise<number> {
    return read(wallet) ?? STARTER_BALANCE_USD;
  }

  async grantWelcome(wallet: string, amountUsd: number): Promise<number> {
    const current = read(wallet);
    if (current !== null) return current;
    write(wallet, amountUsd);
    return amountUsd;
  }

  async startTopUp(wallet: string, amountUsd: number): Promise<TopUpResult> {
    const next = Math.round(((read(wallet) ?? STARTER_BALANCE_USD) + amountUsd) * 100) / 100;
    await new Promise((r) => setTimeout(r, 900));
    write(wallet, next);
    return { topUpId: `mock-${Date.now()}`, status: "succeeded", newBalanceUsd: next };
  }
}

export const balanceService: BalanceService = new MockBalanceService();
