import { NextResponse } from "next/server";
import { APIError, OpenAIError } from "openai";
import { LIMITS } from "@/lib/config";
import { missingConfig } from "@/lib/env";
import { errorMessage, isRecord } from "@/lib/utils";
import { runAgent } from "@/lib/ai/agent";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { visitor } from "@/lib/iris/prove";
import { McpError } from "@/lib/onfra/mcp-client";
import type { ApiMessage, ChatErrorResponse, ChatRequestBody, ChatStreamEvent } from "@/lib/types";

export const maxDuration = 60;

function fail(status: number, code: string, message: string) {
  return NextResponse.json<ChatErrorResponse>({ error: { code, message } }, { status });
}

function parseBody(raw: unknown): ChatRequestBody | string {
  if (!isRecord(raw) || !Array.isArray(raw.messages)) return "Expected a messages array.";

  const messages: ApiMessage[] = [];
  for (const m of raw.messages) {
    if (!isRecord(m) || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") {
      return "Invalid message format.";
    }
    const content = m.content.trim();
    if (!content) continue;
    if (m.role === "user" && content.length > LIMITS.maxMessageChars) {
      return `Messages are limited to ${LIMITS.maxMessageChars} characters.`;
    }
    messages.push({ role: m.role, content: content.slice(0, LIMITS.maxMessageChars) });
  }
  const bounded = messages.slice(-LIMITS.maxHistory);
  if (bounded.length === 0) return "No message provided.";

  if (bounded[bounded.length - 1].role !== "user") return "The last message must come from the user.";

  const walletAddress =
    typeof raw.walletAddress === "string" && /^0x[0-9a-fA-F]{40}$/.test(raw.walletAddress) ? raw.walletAddress : undefined;

  const timeZone = typeof raw.timeZone === "string" && raw.timeZone.length <= 60 ? raw.timeZone : undefined;

  const chatId = typeof raw.chatId === "string" && /^[\w-]{1,60}$/.test(raw.chatId) ? raw.chatId : undefined;

  return { messages: bounded, walletAddress, timeZone, chatId };
}

function toErrorEvent(e: unknown): ChatStreamEvent {
  if (e instanceof McpError) {
    return { kind: "error", code: "mcp_unavailable", message: "I couldn't reach your wallet data just now. Try again in a moment." };
  }
  if (e instanceof OpenAIError) {
    // The cause is in the server log; people only need to know what to do next.
    const busy = e instanceof APIError && e.status === 429;
    return {
      kind: "error",
      code: busy ? "llm_rate" : "llm_error",
      message: busy ? "I'm getting a lot of questions right now. Try again in a minute." : "I couldn't finish that answer. Try again in a moment.",
    };
  }
  return { kind: "error", code: "internal", message: "Something went wrong on my side. Try again in a moment." };
}

const NDJSON = { "content-type": "application/x-ndjson", "cache-control": "no-store" };

/** Passes the question to the OnFRA agent and its answer back, word by word. What it cost stays on the server. */
async function throughAgent(req: Request, body: ChatRequestBody): Promise<Response> {
  let res: Response;
  try {
    res = await askAgent("chat", { ...body, name: "Iris", ...(body.walletAddress && (await visitor(req, body.walletAddress))) }, req.signal);
  } catch (e) {
    console.error("[chat] the agent could not be reached:", errorMessage(e));
    return fail(502, "agent_unavailable", "I couldn't reach my tools just now. Try again in a moment.");
  }
  if (!res.ok || !res.body) {
    console.error(`[chat] the agent answered ${res.status}${res.status === 401 ? ": ONFRA_AGENT_KEY does not match its IRIS_API_KEY" : ""}`);
    // These are written for the person: no balance left, or too many questions.
    const said = (await res.json().catch(() => null)) as ChatErrorResponse | null;
    if ([402, 403, 429, 503].includes(res.status) && said?.error?.message) return fail(res.status, said.error.code, said.error.message);
    const busy = res.status === 429 || res.status === 503;
    return fail(res.status === 429 ? 429 : 502, busy ? "busy" : "agent_error", busy ? "I'm getting a lot of questions right now. Try again in a minute." : "I couldn't finish that answer. Try again in a moment.");
  }
  const encoder = new TextEncoder();
  let rest = "";
  const line = (text: string) => {
    if (!text.trim()) return "";
    const event = JSON.parse(text) as ChatStreamEvent;
    return `${event.kind === "done" ? JSON.stringify({ kind: "done", balanceUsd: event.balanceUsd }) : text}\n`;
  };
  const lines = new TransformStream<string, Uint8Array>({
    transform(chunk, out) {
      const parts = (rest + chunk).split("\n");
      rest = parts.pop() ?? "";
      const ready = parts.map(line).join("");
      if (ready) out.enqueue(encoder.encode(ready));
    },
    flush(out) {
      const ready = line(rest);
      if (ready) out.enqueue(encoder.encode(ready));
    },
  });
  return new Response(res.body.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).pipeThrough(lines), { headers: NDJSON });
}

/** Streams newline-delimited ChatStreamEvent objects. */
export async function POST(req: Request) {
  const missing = missingConfig();
  if (missing.length > 0) {
    console.error(`[chat] not configured. Missing: ${missing.join(", ")}`);
    return fail(503, "config", "Iris isn't set up on this server yet.");
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return fail(400, "bad_request", "Request body must be valid JSON.");
  }

  const body = parseBody(raw);
  if (typeof body === "string") return fail(400, "bad_request", body);

  if (usesAgent()) return throughAgent(req, body);

  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: ChatStreamEvent) => {
        if (abort.signal.aborted) return;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await runAgent(body, emit, abort.signal);
      } catch (e) {
        if (!abort.signal.aborted) {
          console.error("[chat] failed:", errorMessage(e)); // message only: no stacks, keys or headers
          emit(toErrorEvent(e));
        }
      }
      if (!abort.signal.aborted) controller.close();
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, { headers: NDJSON });
}
