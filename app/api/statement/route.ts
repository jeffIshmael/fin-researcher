import { NextResponse } from "next/server";
import { askAgent, usesAgent } from "@/lib/onfra/agent";
import { errorMessage, isRecord, validZone } from "@/lib/utils";
import { loadLedger } from "@/lib/wallet-data/ledger";
import { parsePeriod } from "@/lib/wallet-data/period";

export const maxDuration = 60;

/** Makes the file and hands it straight back. Nothing is stored and there is no public link. */
export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const body = isRecord(raw) ? raw : {};
  const wallet = typeof body.walletAddress === "string" ? body.walletAddress : "";
  const timeZone = validZone(body.timeZone);
  const period = typeof body.period === "string" ? parsePeriod(body.period, Date.now(), timeZone) : null;
  const format = body.format === "csv" ? "csv" : "pdf";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet) || !period) return NextResponse.json({ error: "Expected a wallet and a period." }, { status: 400 });

  try {
    if (usesAgent()) {
      const res = await askAgent("statement", { walletAddress: wallet, period: body.period, format, timeZone });
      if (!res.ok) throw new Error(`The agent answered ${res.status}`);
      const headers = new Headers({ "cache-control": "no-store" });
      for (const name of ["content-type", "content-disposition", "x-payments"]) headers.set(name, res.headers.get(name) ?? "");
      return new Response(res.body, { headers });
    }
    const ledger = await loadLedger(wallet, period.from);
    const payments = ledger.payments.filter((p) => p.at >= period.from && p.at <= period.to);
    const { statementCsv, statementPdf } = await import("@/lib/wallet-data/statement");
    const file = format === "csv" ? new TextEncoder().encode(`﻿${statementCsv(payments)}`) : await statementPdf(ledger, payments, period);
    return new Response(new Uint8Array(file), {
      headers: {
        "content-type": format === "csv" ? "text/csv; charset=utf-8" : "application/pdf",
        "content-disposition": `attachment; filename="iris-statement.${format}"`,
        "cache-control": "no-store",
        "x-payments": String(payments.length),
      },
    });
  } catch (e) {
    console.error("[statement] failed:", errorMessage(e));
    return NextResponse.json({ error: "The explorer did not answer." }, { status: 502 });
  }
}
