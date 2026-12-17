"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { chartOf, IrisReveal, MiniIris } from "@/components/onboarding/iris-reveal";
import { formatMoney, maskAmountsInText } from "@/lib/iris/adapter";
import { welcomeBalanceFor } from "@/lib/iris/balance";
import { fetchScan } from "@/lib/iris/fetch-scan";
import type { ScanFact, ScanStep, WalletScan } from "@/lib/iris/scan";

/** Each line stays until that part has really finished. */
const STEP_TEXT: { id: ScanStep; text: string }[] = [
  { id: "history", text: "Looking through your recent transactions" },
  { id: "flow", text: "Adding up what came in and went out" },
  { id: "people", text: "Finding your most frequent contacts" },
  { id: "fees", text: "Counting your network fees" },
];

/** After this long, say why it takes time. */
const SLOW_MS = 8_000;
/** After this long, offer the chat, which can look things up without the scan. */
const LONG_MS = 20_000;
/** The eye closes, and opens on what it found. */
const BLINK_MS = 230;
const LOOK_MS = 1_100;

const FACTS: Record<ScanFact["id"], { word: (n: number) => string; color?: string; money?: boolean }> = {
  transactions: { word: (n) => (n === 1 ? "transaction" : "transactions") },
  days: { word: (n) => (n === 1 ? "active day" : "active days") },
  in: { word: () => "in, 30 days", color: "text-in", money: true },
  out: { word: () => "out, 30 days", color: "text-out", money: true },
  contacts: { word: (n) => (n === 1 ? "contact" : "contacts") },
};

const MAIN = "min-h-14 w-full shrink-0 rounded-full bg-accent px-5 py-2 type-body font-semibold text-on-accent";
const QUIET = "h-12 w-full shrink-0 type-small font-semibold text-text-muted";

/** Reads the wallet, then shows the best of what it found on one page. The eye stays in place through all of it. */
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
  const [facts, setFacts] = useState<ScanFact[]>([]);
  const [found, setFound] = useState<WalletScan | null>(null);
  /** The same result, once the eye has closed on it. */
  const [shown, setShown] = useState<WalletScan | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [wait, setWait] = useState<"short" | "slow" | "long">("short");
  const [looking, setLooking] = useState(false);
  const onScannedRef = useRef(onScanned);
  useEffect(() => {
    onScannedRef.current = onScanned;
  }, [onScanned]);

  useEffect(() => {
    const controller = new AbortController();
    let glance: ReturnType<typeof setTimeout> | undefined;
    fetchScan(walletAddress, controller.signal, (step, news) => {
      setDone((prev) => (prev.includes(step) ? prev : [...prev, step]));
      if (news.length === 0) return;
      setFacts((prev) => [...prev.filter((f) => !news.some((n) => n.id === f.id)), ...news]);
      setLooking(true);
      clearTimeout(glance);
      glance = setTimeout(() => setLooking(false), LOOK_MS);
    })
      .then((result) => {
        setFound(result);
        onScannedRef.current(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    const slow = setTimeout(() => setWait("slow"), SLOW_MS);
    const long = setTimeout(() => setWait("long"), LONG_MS);
    return () => {
      clearTimeout(slow);
      clearTimeout(long);
      clearTimeout(glance);
      controller.abort();
    };
  }, [walletAddress, attempt]);

  useEffect(() => {
    if (!found) return;
    const t = setTimeout(() => setShown(found), BLINK_MS);
    return () => clearTimeout(t);
  }, [found]);

  const frame = (eye: ReactNode, children: ReactNode) => (
    <div className="flex h-full flex-col overflow-y-auto bg-bg px-6 pb-[max(12px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))]">
      <div className="flex min-h-[132px] flex-1 items-center">
        <div className="flex h-full max-h-[216px] w-full items-center gap-5">{eye}</div>
      </div>
      {children}
    </div>
  );

  if (failed) {
    return frame(
      <IrisReveal eye="sorry" lit={0} />,
      <>
        <h1 className="iris-hello pt-4 text-balance text-text">I couldn&apos;t reach your wallet activity.</h1>
        <p className="type-body mb-6 mt-2 text-text-muted">Something interrupted my search. I haven&apos;t changed anything in your wallet.</p>
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setWait("short");
            setDone([]);
            setFacts([]);
            setAttempt((n) => n + 1);
          }}
          className={MAIN}
        >
          Try again
        </button>
        <button type="button" onClick={() => onStart()} className={QUIET}>
          Go to chat
        </button>
      </>,
    );
  }

  if (!shown) {
    const current = STEP_TEXT.find((s) => !done.includes(s.id)) ?? STEP_TEXT[STEP_TEXT.length - 1];
    const line =
      wait === "short" ? `${current.text}…` : done.length === 0 ? "I'm just waking up. This can take a little longer." : `${current.text}. This can take a little longer.`;
    const long = wait === "long" && !found;
    const order = Object.keys(FACTS);
    return frame(
      <>
        <IrisReveal eye="thinking" lit={done.length / STEP_TEXT.length} looking={looking} slow={wait !== "short"} shut={found !== null} />
        <ul className="min-w-0 flex-1 space-y-1.5" aria-label="Found so far">
          {[...facts]
            .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
            .map((f) => {
              const { word, color, money } = FACTS[f.id];
              return (
                <li key={f.id} className="iris-line-in">
                  <span className={`block truncate text-[17px] font-bold leading-5 tabular-nums ${color ?? "text-text"}`}>
                    {money ? formatMoney(f.value, "USD", hideAmounts) : f.value.toLocaleString("en-US")}
                  </span>
                  <span className="block truncate type-caption text-text-muted">{word(f.value)}</span>
                </li>
              );
            })}
        </ul>
      </>,
      <>
        <h1 className="iris-hello pt-4 text-balance text-text">{long ? "Good things take a moment." : "Let's see what your wallet has been up to."}</h1>
        <p className="type-body mt-2 text-text-muted">
          {long
            ? "I'm still putting your wallet story together. Wait here, or start asking now."
            : "I'm looking through your recent activity to find the things worth knowing."}
        </p>
        <p key={line} role="status" className="iris-line-in mb-4 mt-4 min-h-12 type-body text-accent">
          {line}
        </p>
        {/* Room for the button from the start, so nothing jumps when it appears. */}
        <div className="min-h-14">
          {long && (
            <button type="button" onClick={() => onStart()} className="iris-line-in h-14 w-full rounded-full border border-border type-body font-semibold text-text">
              Go to chat
            </button>
          )}
        </div>
      </>,
    );
  }

  const [first, second] = shown.findings;
  const free = (
    <p className="type-small text-text-muted">
      Your first <span className="font-semibold text-accent">{formatMoney(welcomeBalanceFor(shown))}</span> of questions is on me. After that, questions use your AI balance.
    </p>
  );

  if (!first) {
    const empty = shown.txCount === 0;
    return frame(
      <IrisReveal eye="happy" lit={empty ? 0.12 : 0.3} />,
      <>
        <h1 className="iris-hello pt-4 text-balance text-text">I&apos;m ready when you are.</h1>
        <p className="type-body mb-4 mt-2 text-text-muted">
          {empty
            ? "I couldn't find any activity here yet. Once money moves, I'll have more to tell you."
            : "There isn't much here to sum up yet, but you can already ask me about any payment."}
        </p>
        {free}
        <button type="button" onClick={() => onStart()} className={`${MAIN} mb-3 mt-5`}>
          Start asking
        </button>
      </>,
    );
  }

  const say = (text: string) => maskAmountsInText(text, hideAmounts);
  const chart = chartOf(first, hideAmounts);
  const small = second && chartOf(second, hideAmounts);
  const later = (ms: number) => ({ animationDelay: `${ms}ms` });
  return frame(
    <>
      <IrisReveal eye="happy" lit={1} chart={chart} />
      {first.kind === "flow" && !hideAmounts && (
        <dl className="iris-line-in min-w-0 flex-1 space-y-2" style={later(300)}>
          {(
            [
              ["Came in", first.received, "text-in"],
              ["Went out", first.sent, "text-out"],
            ] as const
          ).map(([k, v, color]) => (
            <div key={k}>
              <dt className="type-caption text-text-muted">{k}</dt>
              <dd className={`truncate text-[17px] font-bold leading-5 tabular-nums ${color}`}>{formatMoney(v)}</dd>
            </div>
          ))}
        </dl>
      )}
    </>,
    <>
      <div className="iris-line-in" style={later(160)}>
        <p className="pt-4 type-body text-text-muted">Here&apos;s what I noticed.</p>
        <h1 className="iris-found mt-1 text-balance text-text">{say(first.text)}</h1>
      </div>
      {second && (
        <div className="iris-line-in mt-4 flex items-center gap-3 border-t border-border pt-4" style={later(340)}>
          {small && <MiniIris chart={small} />}
          <p className="type-body text-text">{say(second.text)}</p>
        </div>
      )}
      <div className="iris-line-in mt-5" style={later(520)}>
        {first.ask && (
          <button type="button" onClick={() => onStart(first.question ?? first.ask)} className={MAIN}>
            {first.ask}
          </button>
        )}
        <button type="button" onClick={() => onStart()} className={QUIET}>
          Ask me anything else
        </button>
        {free}
      </div>
    </>,
  );
}
