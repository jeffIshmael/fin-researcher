import { NextResponse } from "next/server";
import { isRecord, errorMessage } from "@/lib/utils";
import { usesAgent } from "@/lib/onfra/agent";
import { withMcp, type McpSession } from "@/lib/onfra/mcp-client";
import { parseToolResult } from "@/lib/onfra/result-parser";
import { loadLedger } from "@/lib/wallet-data/ledger";
import { summarizeFees } from "@/lib/wallet-data/insights";
import { buildScan, factsFrom, type ScanEvent, type ScanStep } from "@/lib/iris/scan";

export const maxDuration = 60;

async function call(mcp: McpSession, name: string, args: Record<string, unknown>): Promise<unknown> {
  const res = parseToolResult(await mcp.callTool(name, args));
  if (!res.ok) throw new Error(res.error ?? `${name} failed`);
  return res.data;
}

/** Scans one wallet with OnFRA's free tools, streaming each step as it really finishes. No language model. */
export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const wallet = isRecord(raw) && typeof raw.walletAddress === "string" ? raw.walletAddress : "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) {
    return NextResponse.json({ error: { code: "bad_request", message: "Expected a wallet address." } }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: ScanEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
        } catch {
          /* the person left */
        }
      };
      try {
        await withMcp(async (mcp) => {
          const step = async (id: ScanStep, name: string, args: Record<string, unknown>) => {
            const data = await call(mcp, name, args);
            send({ kind: "step", step: id, facts: factsFrom(id, data) });
            return data;
          };
          const base = { wallet_address: wallet, chain: "celo" };
          const feesWork = usesAgent()
            ? step("fees", "get_network_fees", { ...base, period: "90d" }).then((d) => {
                const f = isRecord(d) ? d : {};
                return { usd: Number(f.total_usd) || 0, transactions: Number(f.transactions) || 0 };
              })
            : loadLedger(wallet, Date.now() - 90 * 86_400_000).then((l) => {
            const f = summarizeFees(l, { from: 0, to: Date.now() });
            send({ kind: "step", step: "fees" });
            return { usd: f.total_usd, transactions: f.transactions };
          });
          const [profile, flow, people, fees] = await Promise.allSettled([
            step("history", "analyze_wallet", { ...base, period: "90d" }),
            step("flow", "get_cash_flow_summary", { ...base, period: "30d" }),
            step("people", "get_dominant_counterparties", { ...base, period: "90d", limit: 5 }),
            feesWork,
          ]);
          // Without the history we know nothing; never present that as an empty wallet.
          if (profile.status === "rejected") throw profile.reason;
          send({
            kind: "result",
            scan: buildScan(
              profile.value,
              flow.status === "fulfilled" ? flow.value : null,
              people.status === "fulfilled" ? people.value : null,
              fees.status === "fulfilled" ? fees.value : null,
            ),
          });
        });
      } catch (e) {
        console.error("[scan] failed:", errorMessage(e));
        send({ kind: "error", message: "I couldn't read your wallet just now." });
      }
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
  });

  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
