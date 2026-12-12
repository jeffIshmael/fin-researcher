"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { WELCOME_BALANCE_USD } from "@/lib/iris/balance";
import { IconArrowUp } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";

const TOTAL = 5;

const SAMPLE_QUESTIONS = [
  {
    q: "Where did my money go?",
    a: "Mostly rent. About 60% of what you sent this month.",
  },
  {
    q: "Who do I send to most?",
    a: "Rent and Mama. Together, three quarters of everything you sent.",
  },
  {
    q: "Which day am I always broke?",
    a: "Fridays. That's when most of your spending lands.",
  },
  {
    q: "Is my wallet safe?",
    a: "Two apps can still spend your tokens. Want to review them?",
  },
];

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const getReducedMotionServerSnapshot = () => false;

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

function useTypedText(target: string, active: boolean, reducedMotion: boolean): string {
  const [state, setState] = useState<{ target: string; count: number }>({ target, count: 0 });
  useEffect(() => {
    if (!active || !target || reducedMotion) return;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setState({ target, count: i });
      if (i >= target.length) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [target, active, reducedMotion]);

  if (!active || !target) return "";
  if (reducedMotion) return target;
  return state.target === target ? target.slice(0, state.count) : "";
}

export function OnboardingFlow({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const reduced = usePrefersReducedMotion();
  const touchStartX = useRef<number | null>(null);

  // Screen 2 state
  const [pickedQ, setPickedQ] = useState<number | null>(null);
  useEffect(() => {
    if (step !== 1) return;
    if (reduced) {
      const id = setTimeout(() => setPickedQ(0), 0);
      return () => clearTimeout(id);
    }
    const t = setTimeout(() => {
      setPickedQ((cur) => (cur === null ? 0 : cur));
    }, 2500);
    return () => clearTimeout(t);
  }, [step, reduced]);

  const typedQAnswer = useTypedText(
    pickedQ !== null ? SAMPLE_QUESTIONS[pickedQ].a : "",
    step === 1 && pickedQ !== null,
    reduced,
  );

  // Screen 3 state
  const [txNamed, setTxNamed] = useState(false);
  useEffect(() => {
    if (step !== 2) return;
    const t = setTimeout(() => setTxNamed(true), reduced ? 0 : 2400);
    return () => clearTimeout(t);
  }, [step, reduced]);

  const typedTxAnswer = useTypedText(
    "You sent $20 to a contact you haven't paid before. The network fee was under 1 cent.",
    step === 2,
    reduced,
  );

  // Screen 4 state
  const [scanDone, setScanDone] = useState(false);
  useEffect(() => {
    if (step !== 3) return;
    const t = setTimeout(() => setScanDone(true), reduced ? 0 : 750);
    return () => clearTimeout(t);
  }, [step, reduced]);

  // Screen 5 count-up
  const [displayBal, setDisplayBal] = useState(0);
  useEffect(() => {
    if (step !== 4) return;
    if (reduced) {
      const id = requestAnimationFrame(() => setDisplayBal(WELCOME_BALANCE_USD));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setDisplayBal(WELCOME_BALANCE_USD * p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step, reduced]);

  function goToStep(nextStep: number) {
    setPickedQ(null);
    setTxNamed(false);
    setScanDone(false);
    setDisplayBal(0);
    setStep(nextStep);
  }

  const isLast = step === TOTAL - 1;

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 40) return;
    if (dx < 0 && step < TOTAL - 1) goToStep(step + 1);
    if (dx > 0 && step > 0) goToStep(step - 1);
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex h-full flex-col bg-bg pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))] text-text"
    >
      {/* Top bar: Skip on screens 1 to 4 */}
      <div className="flex h-12 shrink-0 items-center justify-end px-4">
        {!isLast && (
          <button
            type="button"
            onClick={() => goToStep(TOTAL - 1)}
            className="min-h-[44px] px-2 type-small text-text-muted"
          >
            Skip
          </button>
        )}
      </div>

      {/* Stage (upper half) + Copy (lower half) */}
      <div key={step} className="iris-block-enter flex flex-1 flex-col justify-between overflow-y-auto px-6 pb-4">
        <div className="flex flex-1 flex-col justify-center">
          {step === 0 && (
            <div className="flex flex-col items-center justify-center py-4">
              <IrisGlyph size={168} state="wake" surface="bg" ariaLabel="Iris waking up" />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-2.5 py-2">
              {SAMPLE_QUESTIONS.map((item, idx) => {
                const active = pickedQ === idx;
                const align = idx % 2 === 1 ? "ml-6" : "mr-6";
                return (
                  <button
                    key={item.q}
                    type="button"
                    onClick={() => setPickedQ(idx)}
                    className={`block w-[calc(100%-24px)] rounded-[20px] border bg-surface px-4 py-2.5 text-left type-small text-text ${align} ${
                      active ? "border-accent" : "border-border"
                    }`}
                  >
                    {item.q}
                  </button>
                );
              })}
              {pickedQ !== null && (
                <div className="pt-2">
                  <p className="type-caption text-text-muted">Example answer</p>
                  <p className="type-body mt-1 text-text">{typedQAnswer}</p>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3 rounded-[20px] border border-border bg-surface p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg text-accent">
                  <IconArrowUp />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="type-body font-semibold tabular-nums text-text">Sent $20.00</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="type-small text-text-muted">
                      Yesterday, {txNamed ? "Rent" : "New contact"}
                    </span>
                    {txNamed && (
                      <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 type-caption text-accent-2">
                        Name this person
                      </span>
                    )}
                  </div>
                </div>
                <div className="relative shrink-0">
                  {!reduced && (
                    <span
                      aria-hidden
                      className="iris-explain-ring pointer-events-none absolute inset-0 rounded-full border border-accent"
                    />
                  )}
                  <span className="relative block rounded-full border border-border px-3 py-1 type-small text-accent">
                    Explain
                  </span>
                </div>
              </div>
              <p className="type-body text-text">{typedTxAnswer}</p>
            </div>
          )}

          {step === 3 && (
            <div className="relative flex flex-col items-center py-2">
              <div className="relative mb-4 flex items-center justify-center">
                <IrisGlyph size={56} state="static" surface="bg" />
                {!reduced && (
                  <span
                    aria-hidden
                    className="iris-scan-ring pointer-events-none absolute h-56 w-56 rounded-full border border-accent"
                  />
                )}
              </div>
              <div className="w-full space-y-2 rounded-[20px] border border-border bg-surface p-3">
                <div className="rounded-[12px] bg-bg px-3 py-2.5 type-small text-text">
                  Swap app, can spend a limited amount
                </div>
                <div className="rounded-[12px] bg-bg px-3 py-2.5 type-small text-text">
                  Game, can spend a limited amount
                </div>
                <div
                  className={`flex items-center justify-between gap-2 rounded-[12px] border bg-bg px-3 py-2.5 type-small text-text ${
                    scanDone ? "border-danger" : "border-transparent"
                  }`}
                >
                  <span>Unknown app, can spend everything</span>
                  {scanDone && (
                    <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 type-caption text-danger">
                      Review
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col items-center py-4 text-center">
              <IrisGlyph size={120} state="static" surface="bg" />
              <p className="type-display mt-5 tabular-nums text-accent">${displayBal.toFixed(2)}</p>
              <p className="type-small mt-1 text-text-muted">to start asking</p>
            </div>
          )}
        </div>

        {/* Lower half copy */}
        <div className="pt-4">
          {step === 0 && (
            <>
              <h1 className="type-display text-text">Hi, I&apos;m Iris.</h1>
              <p className="type-body mt-2 text-text-muted">
                I help you understand your money, in plain words.
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <h1 className="type-display text-text">Ask your wallet anything.</h1>
              <p className="type-body mt-2 text-text-muted">
                Type a question or tap one. Iris answers in seconds.
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <h1 className="type-display text-text">Every transaction, explained.</h1>
              <p className="type-body mt-2 text-text-muted">
                Tap any transaction to see what happened. Give people names so you always know who is who.
              </p>
            </>
          )}
          {step === 3 && (
            <>
              <h1 className="type-display text-text">Iris only reads.</h1>
              <p className="type-body mt-2 text-text-muted">
                I look at public activity to explain it and warn you. I can never move your money or sign for you.
              </p>
            </>
          )}
          {step === 4 && (
            <>
              <h1 className="type-display text-text">You&apos;re in.</h1>
              <p className="type-body mt-2 text-text-muted">
                Your wallet is already connected. Here&apos;s ${WELCOME_BALANCE_USD.toFixed(2)} on us to start asking.
              </p>
              <p className="type-caption mt-2 text-text-muted">
                Questions cost a fraction of a cent. Add funds anytime.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Dots + Primary CTA */}
      <div className="shrink-0 px-4 pt-2">
        <div className="mb-4 flex items-center justify-center gap-2" aria-label={`Step ${step + 1} of ${TOTAL}`}>
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                i === step ? "w-6 bg-accent" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => (isLast ? onDone() : goToStep(step + 1))}
          className="h-[52px] w-full rounded-[16px] bg-accent type-body font-semibold text-on-accent"
        >
          {isLast ? "Open Iris" : "Next"}
        </button>
      </div>
    </div>
  );
}
