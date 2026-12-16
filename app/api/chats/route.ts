import { NextResponse } from "next/server";
import { visitor } from "@/lib/iris/prove";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { errorMessage, isRecord } from "@/lib/utils";

async function pass(req: Request, path: "chats/list" | "chats/delete") {
  const raw: unknown = await req.json().catch(() => null);
  const wallet = isRecord(raw) && typeof raw.walletAddress === "string" ? raw.walletAddress : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) return NextResponse.json({ error: "That is not a wallet." }, { status: 400 });
  if (!usesAgent()) return NextResponse.json({ chats: [] });
  try {
    const res = await askAgent(path, { walletAddress: wallet, ...(await visitor(req, wallet)) });
    if (res.status === 404) return NextResponse.json({ chats: [] });
    if (!res.ok) throw new Error(`The agent answered ${res.status}`);
    return new Response(res.body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch (e) {
    console.error(`[${path}]`, errorMessage(e));
    return NextResponse.json({ error: "Your chats could not be reached just now." }, { status: 502 });
  }
}

/** The chats kept for this wallet. A POST, so the wallet never ends up in an address or a log. */
export const POST = (req: Request) => pass(req, "chats/list");
export const DELETE = (req: Request) => pass(req, "chats/delete");
