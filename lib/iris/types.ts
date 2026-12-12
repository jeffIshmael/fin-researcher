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
  | {
      type: "comparison";
      current: { label: string; value: number };
      previous: { label: string; value: number };
      sentence: string;
    }
  | { type: "safety_alert"; title: string; body: string }
  | { type: "statement"; url: string; period: string; format: "pdf" | "csv" }
  | { type: "low_balance" };

export type IrisEvent =
  | { kind: "status"; text: string }
  | { kind: "token"; text: string }
  | { kind: "block"; block: IrisBlock }
  | { kind: "done" }
  | { kind: "error"; message: string };

export interface IrisContext {
  walletAddress: string;
  labels: Record<string, string>;
  currency: string;
  language: string;
}

export interface IrisPendingTool {
  toolName: string;
  args: Record<string, unknown>;
  priceUsdt: string;
  purpose: string;
  state: "awaiting" | "running" | "done" | "cancelled";
}

export interface IrisChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  blocks?: IrisBlock[];
  pending?: IrisPendingTool;
  error?: boolean;
  timestamp: number;
  isGreeting?: boolean;
  followUps?: string[];
}

export type SectionId =
  | "snapshot"
  | "people"
  | "activity"
  | "my-month"
  | "wrapped"
  | "safety"
  | "statements"
  | "past-chats"
  | "settings"
  | "how-iris-knows";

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

export interface WrappedData {
  txCount: number;
  received: number;
  sent: number;
  net: number;
  busiestMonth: string;
  monthlyBars: { label: string; value: number; highlight?: boolean }[];
  topPeople: PersonItem[];
  biggestDayDate: string;
  biggestDayAmount: number;
  rhythmDay: string;
  rhythmBars: { label: string; value: number; highlight?: boolean }[];
  topToken: string;
  topTokenPct: number;
  irisNote: string;
}

