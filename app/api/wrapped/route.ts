import { NextResponse } from "next/server";
import { errorMessage, isRecord } from "@/lib/utils";
import { reviewYear } from "@/lib/wallet-data/insights";
import { loadLedger } from "@/lib/wallet-data/ledger";

export const maxDuration = 60;

const YEAR = 2026;

function validZone(raw: unknown): string {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: String(raw) }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const wallet = isRecord(raw) && typeof raw.walletAddress === "string" ? raw.walletAddress : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) return NextResponse.json({ error: "Expected a wallet address." }, { status: 400 });
  try {
    // A day early, so the first hours of the year are there in every time zone.
    const ledger = await loadLedger(wallet, Date.UTC(YEAR, 0, 1) - 86_400_000);
    return NextResponse.json(reviewYear(ledger, YEAR, validZone(isRecord(raw) ? raw.timeZone : "UTC")));
  } catch (e) {
    console.error("[wrapped] failed:", errorMessage(e));
    return NextResponse.json({ error: "The explorer did not answer." }, { status: 502 });
  }
}
