import { NextResponse } from "next/server";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { errorMessage, isRecord } from "@/lib/utils";
import { loadHoldings } from "@/lib/wallet-data/holdings";
import { loadLedger } from "@/lib/wallet-data/ledger";

export const maxDuration = 60;

/** A year of one wallet's payments and what it holds now, for the menu pages. No language model, so it costs no AI balance. */
export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const wallet = isRecord(raw) && typeof raw.walletAddress === "string" ? raw.walletAddress : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) return NextResponse.json({ error: "Expected a wallet address." }, { status: 400 });
  try {
    if (usesAgent()) {
      const res = await askAgent("activity", { walletAddress: wallet });
      if (!res.ok) throw new Error(`The agent answered ${res.status}`);
      return new Response(res.body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
    }
    const [ledger, holdings] = await Promise.all([
      loadLedger(wallet, Date.now() - 365 * 86_400_000),
      loadHoldings(wallet).catch((e: unknown) => {
        console.error("[activity] holdings failed:", errorMessage(e));
        return null;
      }),
    ]);
    return NextResponse.json({ ledger, holdings }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[activity] failed:", errorMessage(e));
    return NextResponse.json({ error: "The explorer did not answer." }, { status: 502 });
  }
}
