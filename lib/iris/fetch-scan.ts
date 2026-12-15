import { readNdjson } from "@/lib/iris/ndjson";
import type { ScanEvent, ScanStep, WalletScan } from "@/lib/iris/scan";

export async function fetchScan(walletAddress: string, signal: AbortSignal, onStep?: (s: ScanStep) => void): Promise<WalletScan> {
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ walletAddress }),
    signal,
  });
  if (!res.ok) throw new Error(`Scan failed (${res.status})`);
  for await (const ev of readNdjson<ScanEvent>(res)) {
    if (ev.kind === "step") onStep?.(ev.step);
    else if (ev.kind === "result") return ev.scan;
    else throw new Error(ev.message);
  }
  throw new Error("The scan ended early.");
}
