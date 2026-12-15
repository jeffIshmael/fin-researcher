"use client";

import { useEffect, useRef, useState } from "react";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { FindingView } from "@/components/onboarding/finding-view";
import { Pages } from "@/components/onboarding/pages";
import { formatMoney } from "@/lib/iris/adapter";
import { welcomeBalanceFor } from "@/lib/iris/balance";
import { fetchScan } from "@/lib/iris/fetch-scan";
import type { ScanStep, WalletScan } from "@/lib/iris/scan";

const STEP_TEXT: { id: ScanStep; text: string }[] = [
  { id: "history", text: "Reading your last 90 days" },
  { id: "flow", text: "Adding up money in and out" },
  { id: "people", text: "Finding your top people" },
  { id: "fees", text: "Counting your network fees" },
];

/**
 * Looks at the wallet, then shows what it found one screen at a time.
 * With introduce, Iris says hello while it works: MiniPay users arrive connected, so there is nothing else to wait for.
 */
export function FirstScan({
  walletAddress,
  introduce,
  hideAmounts,
  onScanned,
  onStart,
}: {
  walletAddress: string;
  introduce: boolean;
  hideAmounts: boolean;
  onScanned: (scan: WalletScan) => void;
  /** question is set when the person picks the suggestion instead of their own question */
  onStart: (question?: string) => void;
}) {
  const [done, setDone] = useState<ScanStep[]>([]);
  const [scan, setScan] = useState<WalletScan | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  /** The introduction waits for a tap, so nobody is rushed past it. */
  const [opened, setOpened] = useState(!introduce);
  const [page, setPage] = useState(0);
  const onScannedRef = useRef(onScanned);
  useEffect(() => {
    onScannedRef.current = onScanned;
  }, [onScanned]);

  useEffect(() => {
    const controller = new AbortController();
    fetchScan(walletAddress, controller.signal, (s) => setDone((prev) => [...prev, s]))
      .then((result) => {
        setScan(result);
        onScannedRef.current(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [walletAddress, attempt]);

  if (failed) {
    return (
      <Pages
        index={0}
        count={1}
        onIndex={() => {}}
        button="Try again"
        onButton={() => {
          setFailed(false);
          setDone([]);
          setAttempt((n) => n + 1);
        }}
        secondary={{ label: "Start asking", onClick: () => onStart() }}
      >
        <div className="flex flex-1 items-center">
          <IrisGlyph size={148} state="idle" ariaLabel="Iris" />
        </div>
        <h1 className="type-title text-text">I couldn&apos;t read your wallet just now.</h1>
        <p className="type-body mt-2 text-text-muted">Nothing is wrong with your money. Try again, or start asking anyway.</p>
      </Pages>
    );
  }

  if (!scan || !opened) {
    const current = STEP_TEXT.find((s) => !done.includes(s.id)) ?? STEP_TEXT[STEP_TEXT.length - 1];
    return (
      <div className="flex h-full flex-col bg-bg px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]">
        <div className="flex flex-1 items-center">
          <IrisGlyph size={introduce ? 208 : 168} state={scan ? "happy" : "thinking"} ariaLabel={scan ? "Iris" : "Iris is looking at your wallet"} />
        </div>
        <h1 className="type-display text-text">{introduce ? "Hey, I'm Iris." : "Analyzing your wallet"}</h1>
        {introduce && (
          <p className="type-body mt-2 text-text-muted">
            I look at your wallet and explain your money in plain words. I can look, but I can never move it.
          </p>
        )}
        <div className={`flex h-14 items-center ${introduce ? "mt-8" : "mb-8 mt-1"}`}>
          {scan ? (
            <button
              type="button"
              onClick={() => setOpened(true)}
              className="iris-block-enter h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent"
            >
              {scan.findings.length > 0 ? "See what I found" : "Continue"}
            </button>
          ) : (
            <p key={current.id} role="status" className="iris-line-in type-body text-accent">
              {current.text}…
            </p>
          )}
        </div>
      </div>
    );
  }

  const count = scan.findings.length + 1;
  const last = page === count - 1;
  const quiet = scan.findings.length === 0;

  return (
    <Pages
      index={page}
      count={count}
      onIndex={setPage}
      button={!last ? "Next" : quiet ? "Start asking" : "What's my money personality?"}
      onButton={() => (last ? onStart(quiet ? undefined : "What's my money personality?") : setPage(page + 1))}
      secondary={last && !quiet ? { label: "I'll ask my own question", onClick: () => onStart() } : undefined}
    >
      <div key={page} className="iris-block-enter flex min-h-0 flex-1 flex-col">
        {!last ? (
          <FindingView finding={scan.findings[page]} hideAmounts={hideAmounts} />
        ) : (
          <>
            <div className="flex flex-1 items-center">
              <IrisGlyph size={148} state="happy" ariaLabel="Iris" />
            </div>
            <h1 className="type-display text-text">{quiet ? "Your wallet looks quiet." : "Now it's your turn."}</h1>
            <p className="type-body mt-2 text-text-muted">
              {quiet && "I couldn't find any activity yet, but you can paste any other wallet and ask about it. "}
              You have <span className="font-semibold text-accent">{formatMoney(welcomeBalanceFor(scan))}</span> from me to start asking.
            </p>
          </>
        )}
      </div>
    </Pages>
  );
}
