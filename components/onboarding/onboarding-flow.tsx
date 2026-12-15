"use client";

import { useEffect, useRef, useState } from "react";
import type { Finding } from "@/lib/iris/scan";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { TOPICS, TopicIcon, type TopicId } from "@/components/iris/topics";
import { FindingView } from "@/components/onboarding/finding-view";
import { Pages } from "@/components/onboarding/pages";

/** One example per topic, in the same view people get for their own wallet. */
const EXAMPLES: { id: TopicId; finding: Finding }[] = [
  { id: "spending", finding: { kind: "share", pct: 48, text: "One person got about half of what you sent." } },
  { id: "flow", finding: { kind: "flow", received: 148.5, sent: 124.25, text: "You kept $24.25 this month." } },
  {
    id: "recurring",
    finding: {
      kind: "recurring",
      text: "Three payments keep coming back.",
      rows: [
        { name: "Rent", usd: 60, when: "Monthly, next on 1 Jan" },
        { name: "Mama", usd: 15, when: "Every two weeks" },
        { name: "Internet", usd: 12, when: "Monthly, next on 5 Jan" },
      ],
    },
  },
  { id: "fees", finding: { kind: "fees", usd: 0.42, transactions: 86, text: "86 transactions cost you 42 cents." } },
  { id: "statements", finding: { kind: "statement", text: "Proof of your money, ready to download." } },
];
const EXAMPLE_MS = 3200;

function ExampleTour() {
  const [current, setCurrent] = useState(0);
  const [touched, setTouched] = useState(false);

  // Plays by itself until someone takes over.
  useEffect(() => {
    if (touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setCurrent((c) => (c + 1) % EXAMPLES.length), EXAMPLE_MS);
    return () => clearTimeout(t);
  }, [current, touched]);

  return (
    <>
      <div key={current} className="iris-block-enter min-h-0 flex-1">
        <FindingView finding={EXAMPLES[current].finding} hideAmounts={false} />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {EXAMPLES.map((e, i) => (
          <button
            key={e.id}
            type="button"
            aria-pressed={i === current}
            onClick={() => {
              setTouched(true);
              setCurrent(i);
            }}
            className={`flex min-h-10 items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5 type-small transition-colors ${
              i === current ? "bg-accent text-on-accent" : "bg-surface text-text"
            }`}
          >
            <TopicIcon id={e.id} />
            {TOPICS[e.id].label}
          </button>
        ))}
      </div>
    </>
  );
}

const CHAT = [
  { from: "you", text: "Where did my money go?" },
  { from: "iris", text: "Mostly to Mama. She got $42 of the $70 you sent." },
  { from: "you", text: "How much have I paid in fees?" },
  { from: "iris", text: "42 cents, all year. Your bank could never." },
  { from: "you", text: "I need a statement for November" },
  { from: "iris", text: "Done. 27 payments, ready to download as a PDF." },
  { from: "you", text: "Roast my spending" },
  { from: "iris", text: "Eleven payments under a dollar. You don't spend money, you sprinkle it." },
] as const;
const ANSWER_MS = 1500;
const READ_MS = 1900;

/** A chat that plays itself, keeping the last two questions on screen. */
function ExampleChat() {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    if (shown >= CHAT.length) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = CHAT[shown].from === "iris" ? ANSWER_MS : READ_MS;
    const t = setTimeout(() => setShown(shown + 1), still ? 0 : wait);
    return () => clearTimeout(t);
  }, [shown]);
  const thinking = shown < CHAT.length && CHAT[shown].from === "iris";

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden py-4" role="img" aria-label="An example chat with Iris">
      {CHAT.slice(Math.max(0, shown - 4), shown).map((m) =>
        m.from === "you" ? (
          <p key={m.text} className="iris-line-in shrink-0 self-end rounded-[22px] rounded-br-[6px] bg-surface px-4 py-2.5 type-body text-text">
            {m.text}
          </p>
        ) : (
          <p key={m.text} className="iris-line-in shrink-0 type-headline text-text">
            {m.text}
          </p>
        ),
      )}
      <IrisGlyph size={36} state={thinking ? "thinking" : "idle"} />
    </div>
  );
}

/** Browsers only, before sign-in. There is no wallet yet, so this is about Iris and everything shown is an example. */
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
        button={page === 2 ? "Get started" : "Next"}
        onButton={() => (page === 2 ? onDone() : setPage(page + 1))}
      >
        <div key={page} className="iris-block-enter flex min-h-0 flex-1 flex-col">
          {page === 0 && (
            <>
              <div className="flex flex-1 items-center">
                <div ref={eyeRef}>
                  <IrisGlyph size={208} state="idle" ariaLabel="Iris" />
                </div>
              </div>
              <h1 className="type-display text-text">Hey, I&apos;m Iris.</h1>
              <p className="type-body mt-2 text-text-muted">
                I look at your wallet and explain your money in plain words. I can look, but I can never move it.
              </p>
            </>
          )}
          {page === 1 && (
            <>
              <h2 className="type-small text-text-muted">Examples of what I can show you</h2>
              <ExampleTour />
            </>
          )}
          {page === 2 && (
            <>
              <h2 className="type-small text-text-muted">An example chat</h2>
              <ExampleChat />
              <h1 className="type-display text-text">Ask me anything.</h1>
              <p className="type-body mt-2 text-text-muted">Serious or silly, I&apos;ll give you a straight answer.</p>
            </>
          )}
        </div>
      </Pages>
    </div>
  );
}
