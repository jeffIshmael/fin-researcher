"use client";

import { useEffect, useRef, useState } from "react";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { FindingView } from "@/components/onboarding/finding-view";
import { Pages } from "@/components/onboarding/pages";
import { formatMoney } from "@/lib/iris/adapter";
import { welcomeBalanceFor } from "@/lib/iris/balance";
import { fetchScan } from "@/lib/iris/fetch-scan";
import type { Finding, ScanStep, WalletScan } from "@/lib/iris/scan";

const STEP_TEXT: { id: ScanStep; text: string }[] = [
  { id: "history", text: "Going through your last 90 days" },
  { id: "flow", text: "Adding up what came in and went out" },
  { id: "people", text: "Seeing who you send to" },
  { id: "fees", text: "Counting your network fees" },
];

/** After this long without a sign, say why it takes time. */
const SLOW_MS = 8000;

/** "Who is it?" makes sense under the finding, but the chat needs the whole question. */
const FULL_QUESTION: Record<string, string> = {
  "Where did it go?": "Where did my money go in the last 30 days?",
  "What was the biggest payment in?": "What was the biggest payment I received in the last 30 days?",
  "Who is it?": "Who do I move the most money with?",
  "Is that a lot?": "How much have I paid in network fees, and is that a lot?",
  "What patterns can you see?": "What patterns can you see in my activity?",
  "How else do I use my wallet?": "Give me an overview of my wallet",
};
const questionFrom = (f: Finding) => (f.ask ? (FULL_QUESTION[f.ask] ?? f.ask) : undefined);

function openersFor(scan: WalletScan): string[] {
  return [
    "What were my biggest transactions?",
    scan.topToken ? `Find my last ${scan.topToken} payment` : "What was my last payment?",
    "Find a payment I can't remember",
    "What's my money personality?",
  ];
}

/**
 * Looks at the wallet, then shows what it found one screen at a time.
 */
export function FirstScan({
  walletAddress,
  hideAmounts,
  onScanned,
  onStart,
}: {
  walletAddress: string;
  hideAmounts: boolean;
  onScanned: (scan: WalletScan) => void;
  /** question is set when the person picks the suggestion instead of their own question */
  onStart: (question?: string) => void;
}) {
  const [done, setDone] = useState<ScanStep[]>([]);
  const [scan, setScan] = useState<WalletScan | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [slow, setSlow] = useState(false);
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
    const wait = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(wait);
      controller.abort();
    };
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
          setSlow(false);
          setDone([]);
          setAttempt((n) => n + 1);
        }}
        secondary={{ label: "Skip to the chat", onClick: () => onStart() }}
      >
        <div className="flex flex-1 items-center">
          <IrisGlyph size={148} state="idle" ariaLabel="Iris" />
        </div>
        <h1 className="type-title text-text">I couldn&apos;t get to your activity just now.</h1>
        <p className="type-body mt-2 text-text-muted">Your money is fine. Try again, or go to the chat and ask me there.</p>
      </Pages>
    );
  }

  if (!scan) {
    const waking = slow && done.length === 0;
    const current = STEP_TEXT.find((s) => !done.includes(s.id)) ?? STEP_TEXT[STEP_TEXT.length - 1];
    return (
      <div className="flex h-full flex-col bg-bg px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]">
        <div className="flex flex-1 items-center">
          <IrisGlyph size={168} state="thinking" ariaLabel="Iris is looking at your wallet" />
        </div>
        <h1 className="type-display text-balance text-text">Let me get to know your wallet.</h1>
        <p className="type-body mt-3 text-text-muted">I&apos;m going through your activity, so you can ask me anything about it.</p>
        <p key={waking ? "waking" : current.id} role="status" className="iris-line-in mb-6 mt-5 flex h-14 items-center type-body text-accent">
          {waking ? "I'm just waking up. This can take a minute." : `${current.text}…`}
        </p>
      </div>
    );
  }

  const count = scan.findings.length + 1;
  const last = page === count - 1;
  const quiet = scan.findings.length === 0;

  const finding = last ? undefined : scan.findings[page];
  const ask = finding && questionFrom(finding);

  return (
    <Pages
      index={page}
      count={count}
      onIndex={setPage}
      button={last ? "Start asking" : "Next"}
      onButton={() => (last ? onStart() : setPage(page + 1))}
      secondary={finding?.ask ? { label: `Ask: ${finding.ask}`, onClick: () => onStart(ask) } : undefined}
    >
      <div key={page} className="iris-block-enter flex min-h-0 flex-1 flex-col">
        {finding ? (
          <FindingView finding={finding} hideAmounts={hideAmounts} />
        ) : (
          <>
            <div className="flex min-h-24 flex-1 items-center">
              <IrisGlyph size={quiet ? 148 : 96} state="happy" ariaLabel="Iris" />
            </div>
            <h1 className="type-display text-balance text-text">{quiet ? "I'm ready when you are." : "I know my way around your wallet now."}</h1>
            <p className="type-body mt-2 text-text-muted">
              {quiet
                ? "I couldn't find any activity here yet. Once money moves, I'll have answers for you."
                : "Ask me about any payment, any month, or where it all goes."}
            </p>
            {!quiet && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Questions to start with">
                {openersFor(scan).map((q) => (
                  <li key={q}>
                    <button type="button" onClick={() => onStart(q)} className="min-h-11 rounded-full border border-border px-3.5 type-small text-text">
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="type-small mt-5 text-text-muted">
              Your first <span className="font-semibold text-accent">{formatMoney(welcomeBalanceFor(scan))}</span> of questions is on me.
            </p>
          </>
        )}
      </div>
    </Pages>
  );
}
