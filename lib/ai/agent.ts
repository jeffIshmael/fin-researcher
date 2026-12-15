import type OpenAI from "openai";
import { LIMITS } from "@/lib/config";
import { getServerEnv } from "@/lib/env";
import { errorMessage, isRecord } from "@/lib/utils";
import { getOpenAI } from "@/lib/ai/openai";
import { SYSTEM_PROMPT, buildContextMessage } from "@/lib/ai/system-prompt";
import { McpError, withMcp, type McpSession } from "@/lib/onfra/mcp-client";
import {
  cardTitle,
  getTools,
  toOpenAITools,
  toolLabel,
  validateArgs,
} from "@/lib/onfra/tools";
import { parseToolResult, stringifyForModel, trimForClient } from "@/lib/onfra/result-parser";
import type { McpTool } from "@/lib/onfra/types";
import { WALLET_TOOLS, isWalletTool, runWalletTool } from "@/lib/ai/wallet-tools";
import { resolveWalletContext, type WalletContext } from "@/lib/validation/wallet";
import type {
  ApiMessage,
  ChatRequestBody,
  ChatStreamEvent,
} from "@/lib/types";

type Msg = OpenAI.Chat.Completions.ChatCompletionMessageParam;
type ChatTool = OpenAI.Chat.Completions.ChatCompletionTool;
type ToolCall = OpenAI.Chat.Completions.ChatCompletionMessageToolCall;
type FunctionToolCall = Extract<ToolCall, { type: "function" }>;
type CreateParams = OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming;

export interface Outcome {
  ok: boolean;
  data?: unknown;
  error?: string;
  paymentRequired?: boolean;
}

export type Emit = (event: ChatStreamEvent) => void;

const isFunctionCall = (c: ToolCall): c is FunctionToolCall => c.type === "function";

function parseArgs(raw: string): Record<string, unknown> | null {
  try {
    const v: unknown = JSON.parse(raw || "{}");
    return isRecord(v) ? v : null;
  } catch {
    return null;
  }
}

/** Runs one model turn, sending words to the person as they are written. */
async function complete(convo: Msg[], emit: Emit, signal: AbortSignal, tools?: ChatTool[]) {
  const env = getServerEnv();
  const params: CreateParams = {
    model: env.model,
    messages: convo,
    max_completion_tokens: LIMITS.maxCompletionTokens,
    stream: true,
  };
  if (env.reasoningEffort) {
    params.reasoning_effort = env.reasoningEffort as CreateParams["reasoning_effort"];
  }
  if (tools && tools.length > 0) {
    params.tools = tools;
    params.tool_choice = "auto";
  }
  let wrote = false;
  const stream = getOpenAI().chat.completions.stream(params, { signal });
  stream.on("content", (delta) => {
    if (!delta) return;
    wrote = true;
    emit({ kind: "token", text: delta });
  });
  const message = (await stream.finalChatCompletion()).choices[0]?.message;
  return { message, wrote };
}

async function executeTool(
  mcp: McpSession,
  tools: McpTool[],
  name: string,
  args: Record<string, unknown>,
): Promise<Outcome> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return { ok: false, error: `Tool "${name}" is not available on the OnFRA server.` };

  const invalid = validateArgs(tool, args);
  if (invalid) return { ok: false, error: `Invalid arguments: ${invalid}` };

  try {
    const parsed = parseToolResult(await mcp.callTool(name, args));
    if (!parsed.ok) return { ok: false, error: parsed.error, paymentRequired: parsed.paymentRequired };
    return { ok: true, data: parsed.data };
  } catch (e) {
    if (e instanceof McpError) {
      return { ok: false, error: e.message, paymentRequired: e.kind === "payment" };
    }
    return { ok: false, error: errorMessage(e) };
  }
}

function toModelMessages(messages: ApiMessage[], wallet: WalletContext): Msg[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "system", content: buildContextMessage(wallet) },
    ...messages.map((m): Msg => ({ role: m.role, content: m.content })),
  ];
}

export async function runAgent(input: ChatRequestBody, emit: Emit, signal: AbortSignal): Promise<void> {
  const wallet = resolveWalletContext(input.messages, input.walletAddress ?? null);
  await withMcp(async (mcp) => {
    const tools = await getTools(mcp);
    await runLoop(mcp, tools, input.messages, wallet, emit, signal);
  });
  emit({ kind: "done" });
}

async function runLoop(
  mcp: McpSession,
  tools: McpTool[],
  messages: ApiMessage[],
  wallet: WalletContext,
  emit: Emit,
  signal: AbortSignal,
): Promise<void> {
  const convo = toModelMessages(messages, wallet);
  const openaiTools = [...toOpenAITools(tools), ...WALLET_TOOLS];
  const done = new Map<string, Promise<string>>(); // dedupe identical calls within one request

  for (let round = 0; round < LIMITS.maxToolRounds; round++) {
    const { message: msg, wrote } = await complete(convo, emit, signal, openaiTools);
    if (!msg) throw new Error("The model returned no response.");

    const calls = (msg.tool_calls ?? []).filter(isFunctionCall);
    if (calls.length === 0) {
      if (!wrote) emit({ kind: "token", text: "I couldn't work that one out. Could you ask it another way?" });
      return;
    }
    if (wrote) emit({ kind: "reset" });

    convo.push({ role: "assistant", content: msg.content, tool_calls: msg.tool_calls });

    // Independent lookups run side by side.
    const results = await Promise.all(
      calls.map((call) => {
        const name = call.function.name;
        const args = parseArgs(call.function.arguments);
        if (!args) return Promise.resolve(JSON.stringify({ error: "Tool arguments were not valid JSON." }));
        const key = `${name}:${JSON.stringify(args)}`;
        let pending = done.get(key);
        if (!pending) {
          emit({ kind: "status", text: `${toolLabel(name)}…` });
          const run = isWalletTool(name) ? runWalletTool(name, args, emit) : executeTool(mcp, tools, name, args);
          pending = run.then((outcome) => {
            if (!outcome.ok) {
              return JSON.stringify({
                error: outcome.paymentRequired ? "This lookup is not available in Iris yet." : (outcome.error ?? "Tool failed."),
              });
            }
            emit({ kind: "card", card: { id: call.id, tool: name, title: cardTitle(name), data: trimForClient(outcome.data) } });
            return stringifyForModel(outcome.data);
          });
          done.set(key, pending);
        }
        return pending;
      }),
    );
    calls.forEach((call, i) => convo.push({ role: "tool", tool_call_id: call.id, content: results[i] }));
    emit({ kind: "status", text: "Putting it into words…" });
  }

  // Safe maximum reached: force a final answer from what we already have.
  convo.push({
    role: "system",
    content: "The tool-call limit was reached. Answer using only the tool results above and say clearly what is missing.",
  });
  const last = await complete(convo, emit, signal);
  if (!last.wrote) emit({ kind: "token", text: "I couldn't work that one out. Could you ask about one thing at a time?" });
}
