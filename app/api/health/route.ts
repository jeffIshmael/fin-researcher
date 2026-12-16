import { NextResponse } from "next/server";
import { missingConfig } from "@/lib/env";
import { errorMessage } from "@/lib/utils";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { withMcp } from "@/lib/onfra/mcp-client";

export const maxDuration = 60;

export async function GET() {
  const missing = missingConfig();
  let mcp: "connected" | "unavailable" = "unavailable";
  let toolCount: number | undefined;
  let mcpError: string | undefined;

  try {
    const tools = await withMcp((s) => s.listTools());
    mcp = "connected";
    toolCount = tools.length;
  } catch (e) {
    mcpError = errorMessage(e);
  }

  // An empty question is turned down either way; only a wrong key gives a 401.
  let agentKey: "right" | "wrong" | "unknown" | undefined;
  if (usesAgent()) agentKey = await askAgent("chats/list", {}).then((r) => (r.status === 401 ? "wrong" : r.status < 500 ? "right" : "unknown")).catch(() => "unknown" as const);

  return NextResponse.json({ configured: missing.length === 0, missing, mcp, toolCount, mcpError, agentKey });
}
