import type {
  AppPermission,
  MoneyWeather,
  PersonItem,
  SnapshotData,
  TransactionItem,
  WrappedData,
} from "@/lib/iris/types";

// MiniPay connects automatically in production; this placeholder is used only as fallback context.
export const DEFAULT_WALLET_ADDRESS = "0x0000000000000000000000000000000000000000";

// TODO(backend): Replace with live cached summary from analyze_wallet / get_cash_flow_summary.
export const MOCK_WEATHER: MoneyWeather = {
  headline: "Quiet week.",
  received7d: 42.0,
  sent7d: 18.0,
  sentence: "Most of what you sent went to Rent.",
  updatedAt: 0,
};

// TODO(backend): Replace with live Snapshot tool calls when a connected MiniPay wallet address is present.
export const MOCK_SNAPSHOT: SnapshotData = {
  totalUsd: 184.5,
  received: 310.0,
  sent: 245.5,
  previousOutflow: 280.0,
  comparisonSentence: "You sent $34.50 less than last month.",
  dailyBars: [
    { label: "W1", value: 42 },
    { label: "W2", value: 68 },
    { label: "W3", value: 35 },
    { label: "W4", value: 100.5, highlight: true },
  ],
  tokens: [
    { symbol: "cUSD", amountUsd: 120.0, pct: 65 },
    { symbol: "USDT", amountUsd: 46.1, pct: 25 },
    { symbol: "USDC", amountUsd: 18.4, pct: 10 },
  ],
  updatedAt: 0,
};

// TODO(backend): Replace with live get_dominant_counterparties output.
export const MOCK_PEOPLE: PersonItem[] = [
  { address: "0x8a10000000000000000000000000000000003f21", label: "Rent", volume: 180.0, count: 2, direction: "out" },
  { address: "0x4c20000000000000000000000000000000009a14", label: "Mama", volume: 95.0, count: 4, direction: "out" },
  { address: "0x7b30000000000000000000000000000000001e88", volume: 42.0, count: 3, direction: "in" },
  {
    address: "0x9f40000000000000000000000000000000007c02",
    label: "Ubeswap",
    isService: true,
    volume: 28.5,
    count: 2,
    direction: "both",
  },
];

// TODO(backend): Replace with live get_wallet_activity / transaction list.
export const MOCK_ACTIVITY: TransactionItem[] = [
  {
    hash: "0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
    direction: "out",
    amount: 18.0,
    currency: "USD",
    counterpartyAddress: "0x8a10000000000000000000000000000000003f21",
    counterpartyLabel: "Rent",
    time: "2h ago",
    dateGroup: "Today",
    networkFee: "Under 1 cent",
    explanation: "You sent $18.00 to Rent. The network fee was under 1 cent.",
    origin: "observed",
  },
  {
    hash: "0x2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c",
    direction: "in",
    amount: 42.0,
    currency: "USD",
    counterpartyAddress: "0x7b30000000000000000000000000000000001e88",
    time: "Yesterday",
    dateGroup: "Yesterday",
    networkFee: "Under 1 cent",
    explanation: "You received $42.00 from a contact you have interacted with before.",
    origin: "observed",
  },
  {
    hash: "0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d",
    direction: "out",
    amount: 25.0,
    currency: "USD",
    counterpartyAddress: "0x4c20000000000000000000000000000000009a14",
    counterpartyLabel: "Mama",
    time: "3 days ago",
    dateGroup: "Earlier this week",
    networkFee: "Under 1 cent",
    explanation: "You sent $25.00 to Mama. The network fee was under 1 cent.",
    origin: "observed",
  },
];

// TODO(backend): Replace with live Safety / token approval scanner.
export const MOCK_PERMISSIONS: AppPermission[] = [
  {
    id: "perm-1",
    appName: "Swap app",
    scope: "Can spend a limited amount",
    risk: "low",
    token: "cUSD",
    explanation: "This app can only spend up to the limit you set when you last swapped.",
  },
  {
    id: "perm-2",
    appName: "Unknown app",
    scope: "Can spend everything",
    risk: "high",
    token: "USDT",
    explanation:
      "This app has unlimited permission to spend your USDT. Removing access creates a standard wallet transaction for you to confirm.",
  },
];

// TODO(backend): Replace monthly series, biggest day, and day-of-week activity from backend.
export const MOCK_WRAPPED_2026: WrappedData = {
  txCount: 48,
  received: 1840.0,
  sent: 1420.0,
  net: 420.0,
  busiestMonth: "August",
  monthlyBars: [
    { label: "J", value: 90 },
    { label: "F", value: 110 },
    { label: "M", value: 135 },
    { label: "A", value: 85 },
    { label: "M", value: 120 },
    { label: "J", value: 140 },
    { label: "J", value: 115 },
    { label: "A", value: 210, highlight: true },
    { label: "S", value: 105 },
    { label: "O", value: 130 },
    { label: "N", value: 95 },
    { label: "D", value: 85 },
  ],
  topPeople: MOCK_PEOPLE.slice(0, 3),
  biggestDayDate: "14 August",
  biggestDayAmount: 195.0,
  rhythmDay: "Fridays",
  rhythmBars: [
    { label: "M", value: 140 },
    { label: "T", value: 180 },
    { label: "W", value: 160 },
    { label: "T", value: 210 },
    { label: "F", value: 390, highlight: true },
    { label: "S", value: 190 },
    { label: "S", value: 150 },
  ],
  topToken: "USDT",
  topTokenPct: 62,
  irisNote: "A steady year. Most of your money stayed in stablecoins and went to the people you rely on.",
};
