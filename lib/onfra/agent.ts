// Iris's private line to the OnFRA agent. Server only: the key must never reach the browser.

const url = () => process.env.ONFRA_AGENT_URL?.trim().replace(/\/$/, "") ?? "";
const key = () => process.env.ONFRA_AGENT_KEY?.trim() ?? "";

/** With both settings in place everything goes through the agent. Without them Iris uses what is built in. */
export const usesAgent = () => url() !== "" && key() !== "";

export const agentMcp = () => ({ url: `${url()}/mcp`, headers: { authorization: `Bearer ${key()}` } });

/** Waits for the agent to wake up, if its host put it to sleep. */
export async function agentAwake(): Promise<boolean> {
  if (!usesAgent()) return true;
  try {
    return (await fetch(`${url()}/health`, { signal: AbortSignal.timeout(55_000), cache: "no-store" })).ok;
  } catch {
    return false;
  }
}

export async function askAgent(path: "chat" | "activity" | "wrapped" | "statement" | "balance" | "topups" | "chats/list" | "chats/delete", body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(`${url()}/v1/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key()}` },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(58_000),
    cache: "no-store",
  });
  if (res.status === 401) console.error("[agent] turned Iris away: ONFRA_AGENT_KEY is not the same as the agent's IRIS_API_KEY.");
  return res;
}
