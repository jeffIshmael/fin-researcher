"use client";

import { useEffect, useState } from "react";
import type { Holdings } from "@/lib/wallet-data/holdings";
import type { Ledger } from "@/lib/wallet-data/ledger";

export interface Activity {
  ledger: Ledger;
  holdings: Holdings | null;
  /** When it was read. Pages use this as "now", so they always agree with each other. */
  readAt: number;
}

const FRESH_MS = 3 * 60_000;
let last: { wallet: string; data: Activity } | null = null;

const fresh = (wallet: string) => (last && last.wallet === wallet && Date.now() - last.data.readAt < FRESH_MS ? last.data : null);

/** A year of activity, read once and shared by every menu page. */
export function useActivity(wallet: string) {
  const [data, setData] = useState<Activity | null>(() => fresh(wallet));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (fresh(wallet)) return;
    const controller = new AbortController();
    fetch("/api/activity", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ walletAddress: wallet }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const next: Activity = { ...((await res.json()) as Omit<Activity, "readAt">), readAt: Date.now() };
        last = { wallet, data: next };
        setData(next);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [wallet, attempt]);

  return {
    data,
    failed,
    retry: () => {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}
