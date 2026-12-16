export type ChatRole = "user" | "assistant";

export interface ApiMessage {
  role: ChatRole;
  content: string;
}

export interface ToolActivityItem {
  id: string;
  name: string;
  label: string;
  args: Record<string, unknown>;
  status: "success" | "error";
  error?: string;
}

export interface ResultCardData {
  id: string;
  tool: string;
  title: string;
  data: unknown;
}

export interface PendingPaidCall {
  toolName: string;
  args: Record<string, unknown>;
  priceUsdt: string;
  purpose: string;
}

export interface ChatRequestBody {
  messages: ApiMessage[];
  /** The signed-in person's own wallet. */
  walletAddress?: string;
  /** Where they are, so "today" means their today. */
  timeZone?: string;
  /** The conversation this question belongs to. */
  chatId?: string;
}

/** What /api/chat streams, one JSON object per line. The new OnFRA backend can speak the same protocol. */
export type ChatStreamEvent =
  | { kind: "status"; text: string }
  | { kind: "token"; text: string }
  | { kind: "reset" }
  | { kind: "card"; card: ResultCardData }
  /** Offer a statement file. The app makes it when the person taps. */
  | { kind: "statement"; walletAddress: string; period: string; format: "pdf" | "csv" }
  | { kind: "done"; balanceUsd?: number }
  | { kind: "error"; code: string; message: string };

export interface ChatSuccessResponse {
  message: string;
  toolActivity: ToolActivityItem[];
  cards: ResultCardData[];
  pending?: PendingPaidCall;
  activeWallet: string | null;
}

export interface ChatErrorResponse {
  error: { code: string; message: string };
}

export type PendingState = "awaiting" | "running" | "done" | "cancelled";

export interface UiMessage {
  id: string;
  role: ChatRole;
  content: string;
  toolActivity?: ToolActivityItem[];
  cards?: ResultCardData[];
  pending?: PendingPaidCall & { state: PendingState };
  error?: boolean;
}
