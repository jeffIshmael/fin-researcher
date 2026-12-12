// TODO(backend): Replace MockBalanceService with real balance, add-funds, and welcome-balance endpoints.
export const WELCOME_BALANCE_USD = 1.0;

export interface TopUpResult {
  topUpId: string;
  status: "confirming" | "succeeded" | "failed";
  newBalanceUsd: number;
  error?: string;
}

export interface BalanceService {
  getBalance(): Promise<number>;
  startTopUp(amountUsd: number): Promise<TopUpResult>;
  getTopUpStatus(topUpId: string): Promise<TopUpResult>;
}

const BALANCE_KEY = "iris_mock_balance_usd";

function readMockBalance(): number {
  try {
    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem(BALANCE_KEY);
      if (raw !== null) {
        const n = Number(raw);
        if (Number.isFinite(n) && n >= 0) return n;
      }
    }
  } catch {
    /* ignore */
  }
  return WELCOME_BALANCE_USD;
}

function writeMockBalance(val: number): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(BALANCE_KEY, val.toFixed(2));
    }
  } catch {
    /* ignore */
  }
}

export class MockBalanceService implements BalanceService {
  async getBalance(): Promise<number> {
    return readMockBalance();
  }

  async startTopUp(amountUsd: number): Promise<TopUpResult> {
    const current = readMockBalance();
    const next = Math.round((current + amountUsd) * 100) / 100;
    await new Promise((r) => setTimeout(r, 900));
    writeMockBalance(next);
    return {
      topUpId: `mock-${Date.now()}`,
      status: "succeeded",
      newBalanceUsd: next,
    };
  }

  async getTopUpStatus(topUpId: string): Promise<TopUpResult> {
    return {
      topUpId,
      status: "succeeded",
      newBalanceUsd: readMockBalance(),
    };
  }
}

export const balanceService: BalanceService = new MockBalanceService();

export function estimateQuestionsLeft(balanceUsd: number): number {
  if (balanceUsd <= 0) return 0;
  return Math.max(1, Math.round(balanceUsd / 0.0056));
}

