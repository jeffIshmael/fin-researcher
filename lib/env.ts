// Server-only environment access. Never import this from a client component.
import { DEFAULT_MCP_URL } from "@/lib/config";
import { agentMcp, usesAgent } from "@/lib/onfra/agent";

export function getServerEnv() {
  return {
    mcpUrl: usesAgent() ? agentMcp().url : process.env.ONFRA_MCP_URL?.trim() || DEFAULT_MCP_URL,
    mcpHeaders: usesAgent() ? agentMcp().headers : undefined,
    openaiKey: process.env.OPENAI_API_KEY?.trim() || "",
    model: process.env.OPENAI_MODEL?.trim() || "",
    reasoningEffort: process.env.OPENAI_REASONING_EFFORT?.trim() || "",
  };
}

/** Names (never values) of required variables that are not set. */
export function missingConfig(): string[] {
  // The agent has its own OpenAI key, so Iris needs none of her own.
  if (usesAgent()) return [];
  const env = getServerEnv();
  const missing: string[] = [];
  if (!env.openaiKey) missing.push("OPENAI_API_KEY");
  if (!env.model) missing.push("OPENAI_MODEL");
  return missing;
}
