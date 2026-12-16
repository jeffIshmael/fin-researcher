// Iris's private line to the OnFRA agent. Server only: the key must never reach the browser.

const url = () => process.env.ONFRA_AGENT_URL?.trim().replace(/\/$/, "") ?? "";
const key = () => process.env.ONFRA_AGENT_KEY?.trim() ?? "";

/** With both settings in place everything goes through the agent. Without them Iris uses what is built in. */
export const usesAgent = () => url() !== "" && key() !== "";

export const agentMcp = () => ({ url: `${url()}/mcp`, headers: { authorization: `Bearer ${key()}` } });

export function askAgent(path: "chat" | "activity" | "wrapped" | "statement" | "balance" | "topups" | "chats/list" | "chats/delete", body: unknown, signal?: AbortSignal): Promise<Response> {
  return fetch(`${url()}/v1/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key()}` },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(58_000),
    cache: "no-store",
  });
}
