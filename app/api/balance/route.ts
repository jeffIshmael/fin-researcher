import { NextResponse } from "next/server";
import { visitor } from "@/lib/iris/prove";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { errorMessage, isRecord } from "@/lib/utils";

export const maxDuration = 60;

/** What is left for questions. "off" until the agent has a database; then nobody is charged. */
export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const wallet = isRecord(raw) && typeof raw.walletAddress === "string" ? raw.walletAddress : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) return NextResponse.json({ error: "That is not a wallet." }, { status: 400 });
  if (!usesAgent()) return NextResponse.json({ off: true });
  try {
    const res = await askAgent("balance", { walletAddress: wallet, ...(await visitor(req, wallet)) });
    if (res.status === 404) return NextResponse.json({ off: true });
    if (!res.ok) throw new Error(`The agent answered ${res.status}`);
    return new Response(res.body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch (e) {
    console.error("[balance]", errorMessage(e));
    return NextResponse.json({ error: "I couldn't read your AI balance just now." }, { status: 502 });
  }
}
