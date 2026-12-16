import OpenAI, { OpenAIError } from "openai";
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

type Input = OpenAI.Responses.ResponseInputItem;
type FunctionTool = OpenAI.Responses.FunctionTool;
type FunctionCall = OpenAI.Responses.ResponseFunctionToolCall;
type StreamParams = Parameters<OpenAI["responses"]["stream"]>[0];

export interface Outcome {
  ok: boolean;
  data?: unknown;
  error?: string;
  paymentRequired?: boolean;
}

export type Emit = (event: ChatStreamEvent) => void;

function parseArgs(raw: string): Record<string, unknown> | null {
  try {
    const v: unknown = JSON.parse(raw || "{}");
    return isRecord(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * Runs one model turn, sending words to the person as they are written.
 * Uses the Responses API: newer models refuse tools together with reasoning on Chat Completions.
 */
async function complete(convo: Input[], emit: Emit, signal: AbortSignal, tools: FunctionTool[] = []) {
  const env = getServerEnv();
  const reasons = env.reasoningEffort !== "" && env.reasoningEffort !== "none";
  const params: StreamParams = {
    model: env.model,
    input: convo,
    max_output_tokens: LIMITS.maxOutputTokens,
    // Nothing about a person's wallet is kept at OpenAI for later turns.
    store: false,
    ...(env.reasoningEffort && { reasoning: { effort: env.reasoningEffort as OpenAI.ReasoningEffort } }),
    // Lets the model pick up its own thinking after a tool answers.
    ...(reasons && { include: ["reasoning.encrypted_content" as const] }),
    ...(tools.length > 0 && { tools, tool_choice: "auto" as const }),
  };
  let wrote = false;
  const stream = getOpenAI().responses.stream(params, { signal });
  stream.on("response.output_text.delta", (e) => {
    if (!e.delta) return;
    wrote = true;
    emit({ kind: "token", text: e.delta });
  });
  const response = await stream.finalResponse();
  if (response.status === "failed") throw new OpenAIError(response.error?.message ?? "The model failed without a reason.");

  const calls: FunctionCall[] = [];
  const carry: Input[] = [];
  for (const item of response.output) {
    if (item.type === "function_call") {
      calls.push(item);
      carry.push({ type: "function_call", call_id: item.call_id, name: item.name, arguments: item.arguments });
    } else if (item.type === "reasoning" && item.encrypted_content) {
      carry.push(item);
    }
  }
  return { calls, carry, wrote };
}

async function executeTool(
  mcp: McpSession | null,
  tools: McpTool[],
  name: string,
  args: Record<string, unknown>,
): Promise<Outcome> {
  const tool = tools.find((t) => t.name === name);
  if (!mcp || !tool) return { ok: false, error: `Tool "${name}" is not available on the OnFRA server.` };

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

function toModelMessages(messages: ApiMessage[], wallet: WalletContext): Input[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "system", content: buildContextMessage(wallet) },
    ...messages.map((m): Input => ({ role: m.role, content: m.content })),
  ];
}

export async function runAgent(input: ChatRequestBody, emit: Emit, signal: AbortSignal): Promise<void> {
  const wallet = resolveWalletContext(input.messages, input.walletAddress ?? null);
  try {
    await withMcp(async (mcp) => {
      const tools = await getTools(mcp);
      await runLoop(mcp, tools, input.messages, wallet, emit, signal);
    });
  } catch (e) {
    // Only connecting can throw this. Iris's own tools still work without OnFRA, so she answers with those.
    if (!(e instanceof McpError)) throw e;
    console.error("[chat] OnFRA is unreachable, answering without it:", errorMessage(e));
    await runLoop(null, [], input.messages, wallet, emit, signal);
  }
  emit({ kind: "done" });
}

async function runLoop(
  mcp: McpSession | null,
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
    const { calls, carry, wrote } = await complete(convo, emit, signal, openaiTools);
    if (calls.length === 0) {
      if (!wrote) emit({ kind: "token", text: "I couldn't work that one out. Could you ask it another way?" });
      return;
    }
    if (wrote) emit({ kind: "reset" });

    convo.push(...carry);

    // Independent lookups run side by side.
    const results = await Promise.all(
      calls.map((call) => {
        const name = call.name;
        const args = parseArgs(call.arguments);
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
            emit({ kind: "card", card: { id: call.call_id, tool: name, title: cardTitle(name), data: trimForClient(outcome.data) } });
            return stringifyForModel(outcome.data);
          });
          done.set(key, pending);
        }
        return pending;
      }),
    );
    calls.forEach((call, i) => convo.push({ type: "function_call_output", call_id: call.call_id, output: results[i] }));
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
