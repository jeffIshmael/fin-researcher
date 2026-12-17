import { NextResponse } from "next/server";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { CARD_YEAR, isWholeReview } from "@/lib/iris/recap/card";
import { errorMessage, isRecord, validZone } from "@/lib/utils";
import { reviewYear } from "@/lib/wallet-data/insights";
import { loadLedger } from "@/lib/wallet-data/ledger";

export const maxDuration = 60;

/** The year asked for, or this recap's own. */
const yearOf = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 2020 && v <= new Date().getUTCFullYear() + 1 ? v : CARD_YEAR);

export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const wallet = isRecord(raw) && typeof raw.walletAddress === "string" ? raw.walletAddress : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) return NextResponse.json({ error: "Expected a wallet address." }, { status: 400 });
  const year = yearOf(isRecord(raw) ? raw.year : undefined);
  try {
    if (usesAgent()) {
      const res = await askAgent("wrapped", { walletAddress: wallet, year, timeZone: validZone(isRecord(raw) ? raw.timeZone : "UTC") });
      if (!res.ok) throw new Error(`The agent answered ${res.status}`);
      const review: unknown = await res.json();
      if (isWholeReview(review)) return NextResponse.json(review, { headers: { "cache-control": "no-store" } });
      // An agent from before this recap leaves parts out. Iris can work the year out by herself.
    }
    // A day early, so the first hours of the year are there in every time zone.
    const ledger = await loadLedger(wallet, Date.UTC(year, 0, 1) - 86_400_000);
    return NextResponse.json(reviewYear(ledger, year, validZone(isRecord(raw) ? raw.timeZone : "UTC")));
  } catch (e) {
    console.error("[wrapped] failed:", errorMessage(e));
    return NextResponse.json({ error: "The explorer did not answer." }, { status: 502 });
  }
}
