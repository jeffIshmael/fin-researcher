export type DataOrigin = "observed" | "calculated" | "classified" | "interpreted";

export const ORIGIN_LABELS: Record<DataOrigin, string> = {
  observed: "From the blockchain",
  calculated: "Calculated",
  classified: "Iris's label",
  interpreted: "Iris's take",
};

export interface TransactionItem {
  hash: string;
  direction: "in" | "out";
  amount: number;
  currency: string;
  counterpartyAddress?: string;
  counterpartyLabel?: string;
  isService?: boolean;
  time: string;
  dateGroup?: string;
  networkFee?: string;
  explanation?: string;
  origin?: DataOrigin;
  limitations?: string[];
}

export interface PersonItem {
  address: string;
  label?: string;
  isService?: boolean;
  volume: number;
  count?: number;
  kind?: "person" | "app";
  direction: "in" | "out" | "both";
}

export type IrisBlock =
  | { type: "text"; text: string }
  | {
      type: "stat_tiles";
      tiles: { label: string; value: number; currency: string; tone?: "in" | "out" | "neutral" }[];
    }
  | {
      type: "transaction";
      hash: string;
      direction: "in" | "out";
      amount: number;
      currency: string;
      counterpartyAddress?: string;
      counterpartyLabel?: string;
      time: string;
      networkFee?: string;
      explanation?: string;
      origin?: DataOrigin;
      limitations?: string[];
    }
  | {
      type: "people";
      people: PersonItem[];
    }
  | {
      type: "bar_chart";
      title: string;
      bars: { label: string; value: number; highlight?: boolean }[];
      caption?: string;
    }
  | { type: "flow"; received: number; sent: number; period: string }
  | { type: "breakdown"; title: string; total: number | null; rows: { label: string; address?: string; value: number }[] }
  | {
      type: "comparison";
      current: { label: string; value: number };
      previous: { label: string; value: number };
      sentence: string;
    }
  | { type: "safety_alert"; title: string; body: string }
  | { type: "statement"; walletAddress: string; period: string; format: "pdf" | "csv" }
  | { type: "fees"; period: string; total: number; transactions: number; average: number; percentOfSent: number | null }
  | {
      type: "payments";
      /** Whose payments these are, so "from" and "to" can be shown. */
      wallet?: string;
      items: { direction: "in" | "out"; usd: number | null; amount: number; token: string; address: string; name: string | null; at: string; swap: boolean; got?: { token: string; amount: number }; hash?: string; feeUsd?: number | null }[];
    }
  | {
      type: "recurring";
      items: { direction: "in" | "out"; address: string; name: string | null; usd: number; sameAmount: boolean; rhythm: string; next: string | null }[];
    }
  /** A year of any wallet, with a button that plays its full story. */
  | { type: "wrapped"; wallet: string; year: number; personality: string | null; payments: number; activeDays: number; month: string | null; token: string | null }
  | { type: "low_balance" }
  /** There is money on this wallet, added from another device. */
  | { type: "confirm_wallet" };

export type IrisEvent =
  | { kind: "status"; text: string }
  | { kind: "token"; text: string }
  /** Drop the text so far: Iris was thinking out loud before looking something up. */
  | { kind: "reset" }
  | { kind: "block"; block: IrisBlock }
  | { kind: "done"; balanceUsd?: number }
  | { kind: "error"; message: string; code?: string };

export interface IrisContext {
  walletAddress: string;
  chatId: string;
  labels: Record<string, string>;
  currency: string;
  language: string;
}

export interface IrisChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  blocks?: IrisBlock[];
  error?: boolean;
  timestamp: number;
  isGreeting?: boolean;
  followUps?: string[];
}

export type SectionId =
  | "my-iris"
  | "money-flow"
  | "people"
  | "tokens"
  | "transactions"
  | "wrapped"
  | "statements"
  | "past-chats"
  | "settings"
  | "how-iris-knows"
  | "terms"
  | "privacy";

export interface SavedChat {
  id: string;
  title: string;
  updatedAt: number;
  messages: IrisChatMessage[];
}

export interface AppPermission {
  id: string;
  appName: string;
  scope: string;
  risk: "low" | "high";
  token: string;
  explanation: string;
}

export interface MoneyWeather {
  headline: string;
  received7d: number;
  sent7d: number;
  sentence: string;
  updatedAt: number;
}

export interface TokenShare {
  symbol: string;
  amountUsd: number;
  pct: number;
}

export interface SnapshotData {
  totalUsd: number;
  received: number;
  sent: number;
  previousOutflow: number;
  comparisonSentence: string;
  dailyBars: { label: string; value: number; highlight?: boolean }[];
  tokens: TokenShare[];
  updatedAt: number;
}
