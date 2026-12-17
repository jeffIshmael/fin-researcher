import { humanize } from "@/lib/utils";

const LABELS: Record<string, string> = {
  find_payments: "Searching your transactions",
  get_network_fees: "Adding up network fees",
  find_recurring_payments: "Looking for payments that repeat",
  get_monthly_history: "Going month by month",
  get_year_review: "Looking back at the year",
  prepare_statement: "Preparing your statement",
  analyze_wallet: "Looking over the wallet",
  get_cash_flow_summary: "Adding up money in and out",
  get_token_balances: "Checking what you hold",
  get_token_breakdown: "Checking which stablecoins",
  compare_periods: "Comparing the two periods",
  get_spending_breakdown: "Following where it went",
  get_dominant_counterparties: "Finding your top people",
  get_wallet_activity: "Checking your rhythm",
  generate_transaction_statement: "Making your statement",
  explain_transaction: "Reading that transaction",
};

const CARD_TITLES: Record<string, string> = {
  analyze_wallet: "Wallet profile",
  get_cash_flow_summary: "Cash flow",
  get_token_balances: "Token balances",
  get_token_breakdown: "Token breakdown",
  compare_periods: "Period comparison",
  get_spending_breakdown: "Spending breakdown",
  get_dominant_counterparties: "Top people",
  get_wallet_activity: "Wallet activity",
  generate_transaction_statement: "Statement",
  explain_transaction: "Transaction explanation",
};

export const toolLabel = (name: string) => LABELS[name] ?? humanize(name);
export const cardTitle = (name: string) => CARD_TITLES[name] ?? humanize(name);
