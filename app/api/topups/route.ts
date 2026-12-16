import { NextResponse } from "next/server";
import { visitor } from "@/lib/iris/prove";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { errorMessage, isRecord } from "@/lib/utils";

export const maxDuration = 60;

/** Hands a payment to the agent, which checks it on Celo before adding anything. */
export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  if (!isRecord(raw) || !usesAgent()) return NextResponse.json({ status: "refused", reason: "Adding funds isn't open yet." }, { status: 400 });
  try {
    const res = await askAgent("topups", { ...raw, ...(await visitor(req, String(raw.walletAddress))) });
    if (res.status === 400 || res.status === 404) return NextResponse.json({ status: "refused", reason: "Adding funds isn't working just now. Nothing was taken." });
    if (!res.ok) throw new Error(`The agent answered ${res.status}`);
    return new Response(res.body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch (e) {
    console.error("[topups]", errorMessage(e));
    // Not a refusal: the payment may have gone through, and it will still be found.
    return NextResponse.json({ status: "waiting" });
  }
}
