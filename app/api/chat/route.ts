import { NextResponse } from "next/server";
import OpenAI from "openai";
import { LIMITS } from "@/lib/config";
import { missingConfig } from "@/lib/env";
import { errorMessage, isRecord } from "@/lib/utils";
import { runAgent } from "@/lib/ai/agent";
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

  return { messages: bounded, walletAddress };
}

function toErrorEvent(e: unknown): ChatStreamEvent {
  if (e instanceof McpError) {
    return { kind: "error", code: "mcp_unavailable", message: "I couldn't reach your wallet data just now. Try again in a moment." };
  }
  if (e instanceof OpenAI.APIError) {
    // The cause is in the server log; people only need to know what to do next.
    const busy = e.status === 429;
    return {
      kind: "error",
      code: busy ? "llm_rate" : "llm_error",
      message: busy ? "I'm getting a lot of questions right now. Try again in a minute." : "I couldn't finish that answer. Try again in a moment.",
    };
  }
  return { kind: "error", code: "internal", message: "Something went wrong on my side. Try again in a moment." };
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

  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
