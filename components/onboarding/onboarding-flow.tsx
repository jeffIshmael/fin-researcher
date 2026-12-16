"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { INTRO_BODY, INTRO_PROMISE, INTRO_TITLE } from "@/lib/iris/voice";
import { IconArrowUp, IconDocument, IconFee } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { TOPICS, TopicIcon, type TopicId } from "@/components/iris/topics";
import { IrisChart } from "@/components/iris/iris-chart";
import { Pages } from "@/components/onboarding/pages";

const ABOUT: TopicId[] = ["spending", "flow", "recurring", "transactions", "fees"];

function Answer({ icon, tint, title, detail, value }: { icon: ReactNode; tint: TopicId; title: string; detail: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <span
        aria-hidden
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#101010]"
        style={{ background: `var(--tint-${tint})` }}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block type-body font-semibold text-text">{title}</span>
        <span className="block type-small text-text-muted">{detail}</span>
      </span>
      <span className="type-body font-semibold tabular-nums text-text">{value}</span>
    </div>
  );
}

/** An example chat. Every question here is one Iris can really answer. */
const CHAT: { ask: string; answer: ReactNode }[] = [
  {
    ask: "Get me the transaction where I sent 50 USDC",
    answer: <Answer icon={<IconArrowUp />} tint="transactions" title="Sent to Amina" detail="12 Nov at 14:32" value="50 USDC" />,
  },
  {
    ask: "How much have I spent on fees this month?",
    answer: <Answer icon={<IconFee />} tint="fees" title="Just 12 cents" detail="Across 23 transactions" value="$0.12" />,
  },
  {
    ask: "Give me this month's transaction statement",
    answer: <Answer icon={<IconDocument />} tint="statements" title="December statement" detail="Ready to download" value="PDF" />,
  },
];
const FIRST_MS = 500;
const THINK_MS = 800;
const READ_MS = 1100;

/** Plays once, then everything stays so it can be read. */
function ExampleChat() {
  /** Counts up: question, answer, question, answer… */
  const [step, setStep] = useState(0);
  const end = CHAT.length * 2;
  useEffect(() => {
    if (step >= end) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = still ? 0 : step === 0 ? FIRST_MS : step % 2 === 1 ? THINK_MS : READ_MS;
    const t = setTimeout(() => setStep(still ? end : step + 1), wait);
    return () => clearTimeout(t);
  }, [step, end]);

  return (
    <div className="flex flex-1 flex-col gap-5 pt-6">
      {CHAT.map((c, i) => (
        // Hidden lines keep their space, so nothing jumps as the chat plays.
        <div key={c.ask} className="flex flex-col gap-2">
          <p
            className={`max-w-[88%] self-end rounded-[22px] rounded-br-[6px] bg-surface px-4 py-2.5 type-body text-text ${step > i * 2 ? "iris-line-in" : "opacity-0"}`}
          >
            {c.ask}
          </p>
          <div className="relative">
            <div className={step > i * 2 + 1 ? "iris-line-in" : "opacity-0"}>{c.answer}</div>
            {step === i * 2 + 1 && (
              <span className="absolute left-0 top-2" aria-hidden>
                <IrisGlyph size={32} state="thinking" />
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Three pages about Iris, before any wallet is read. Everything shown is an example. */
export function OnboardingFlow({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const eyeRef = useRef<HTMLDivElement>(null);

  // The eye follows the finger. Set straight on the element so React does not re-render on every move.
  function lookAt(x: number, y: number) {
    const eye = eyeRef.current?.getBoundingClientRect();
    if (!eye) return;
    const clamp = (n: number) => Math.max(-9, Math.min(9, n));
    rootRef.current?.style.setProperty("--gx", String(clamp((x - (eye.left + eye.width / 2)) / 16)));
    rootRef.current?.style.setProperty("--gy", String(clamp((y - (eye.top + eye.height / 2)) / 22)));
  }
  function lookAhead() {
    rootRef.current?.style.setProperty("--gx", "0");
    rootRef.current?.style.setProperty("--gy", "0");
  }

  return (
    <div
      ref={rootRef}
      className="h-full"
      onPointerDown={(e) => lookAt(e.clientX, e.clientY)}
      onPointerMove={(e) => lookAt(e.clientX, e.clientY)}
      onPointerUp={lookAhead}
      onPointerCancel={lookAhead}
    >
      <Pages
        index={page}
        count={3}
        onIndex={setPage}
        button={page === 2 ? "Proceed" : "Next"}
        onButton={() => (page === 2 ? onDone() : setPage(page + 1))}
      >
        <div key={page} className="iris-block-enter flex min-h-0 flex-1 flex-col">
          {page === 0 && (
            <>
              <div className="flex flex-1 items-center">
                <div ref={eyeRef}>
                  <IrisGlyph size={168} state="idle" ariaLabel="Iris" />
                </div>
              </div>
              <h1 className="type-display text-balance text-text">{INTRO_TITLE}</h1>
              <p className="type-body mt-3 text-text-muted">{INTRO_BODY}</p>
              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2.5">
                {ABOUT.map((id) => (
                  <li key={id} className="flex items-center gap-2 type-small text-text">
                    <TopicIcon id={id} />
                    {TOPICS[id].label}
                  </li>
                ))}
              </ul>
            </>
          )}
          {page === 1 && (
            <>
              <h1 className="type-display text-text">Just ask me.</h1>
              <ExampleChat />
            </>
          )}
          {page === 2 && (
            <>
              <div className="flex min-h-0 flex-1 items-center">
                <IrisChart parts={[{ share: 1, color: "var(--accent)" }]} center="?" caption="your wallet" label="What is in your wallet?" />
              </div>
              <h1 className="type-display text-balance text-text">Now, let&apos;s see what your wallet says about you.</h1>
              <p className="type-body mt-3 text-text-muted">
                I&apos;ll go through your last 90 days and show you what stands out. You might be surprised.
              </p>
              <p className="type-small mt-4 text-text-muted">{INTRO_PROMISE}</p>
            </>
          )}
        </div>
      </Pages>
    </div>
  );
}
