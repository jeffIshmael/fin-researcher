"use client";

import { useSyncExternalStore } from "react";
import { isWrappedWindowOpen } from "@/lib/iris/adapter";
import { IrisGlyph } from "@/components/iris/iris-glyph";

const STARTERS = [
  "Where did my money go this month?",
  "What was my last payment?",
  "What's my money personality?",
  "Roast my spending",
  "I need a statement",
];
const QUIET_STARTERS = ["What can you tell me about a wallet?", "How do you work?"];

const noSubscribe = () => () => {};

function useGreeting(): string {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      const h = new Date().getHours();
      return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    },
    () => "Hello",
  );
}

/** An empty chat: a hello, the year's Wrapped, and a few questions to start from. */
export function ChatHome({
  name,
  quiet,
  disabled,
  onAsk,
  onOpenWrapped,
}: {
  name: string;
  /** Nothing was found in this wallet, so questions about it would go nowhere. */
  quiet: boolean;
  disabled: boolean;
  onAsk: (question: string) => void;
  onOpenWrapped: () => void;
}) {
  const greeting = useGreeting();

  return (
    <>
      <div className="mb-auto pb-6 pt-5">
        <p className="type-body text-text-muted">
          {greeting}, {name}
        </p>
        <h1 className="type-title mt-1 text-balance text-text">
          {quiet ? "Paste any wallet and ask me about it." : "What do you want to know about your money?"}
        </h1>
      </div>

      {!quiet && isWrappedWindowOpen() && (
        <button type="button" onClick={onOpenWrapped} className="flex w-full items-center gap-3 rounded-[20px] bg-accent p-3 text-left text-on-accent">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#101010]">
            <IrisGlyph size={32} state="static" />
          </span>
          <span>
            <span className="block type-body font-semibold">Your 2026 Wrapped</span>
            <span className="block type-small">See your year in money</span>
          </span>
        </button>
      )}

      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Example questions">
        {(quiet ? QUIET_STARTERS : STARTERS).map((q) => (
          <li key={q}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAsk(q)}
              className="min-h-11 rounded-full border border-border px-3.5 type-small text-text disabled:opacity-40"
            >
              {q}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
