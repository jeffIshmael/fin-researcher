import { readNdjson } from "@/lib/iris/ndjson";
import type { ScanEvent, ScanFact, ScanStep, WalletScan } from "@/lib/iris/scan";

async function scanOnce(walletAddress: string, signal: AbortSignal, onStep?: (s: ScanStep, facts: ScanFact[]) => void): Promise<WalletScan> {
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ walletAddress }),
    signal,
  });
  if (!res.ok) throw new Error(`Scan failed (${res.status})`);
  for await (const ev of readNdjson<ScanEvent>(res)) {
    if (ev.kind === "step") onStep?.(ev.step, ev.facts ?? []);
    else if (ev.kind === "result") return ev.scan;
    else throw new Error(ev.message);
  }
  throw new Error("The scan ended early.");
}

const KEEP_TRYING_MS = 80_000;

/** Looks at the wallet. Tries again by itself for a while, as the agent may still be waking up. */
export async function fetchScan(walletAddress: string, signal: AbortSignal, onStep?: (s: ScanStep, facts: ScanFact[]) => void): Promise<WalletScan> {
  const until = Date.now() + KEEP_TRYING_MS;
  for (;;) {
    try {
      return await scanOnce(walletAddress, signal, onStep);
    } catch (e) {
      if (signal.aborted || Date.now() > until) throw e;
      await new Promise((go) => setTimeout(go, 3000));
      if (signal.aborted) throw e;
    }
  }
}
