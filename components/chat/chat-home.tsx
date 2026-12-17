"use client";

import { useState, useSyncExternalStore } from "react";
import { isWrappedWindowOpen } from "@/lib/iris/adapter";
import { EXTERNAL_WALLET_QUESTION, startersFor } from "@/lib/iris/voice";
import { IrisGlyph } from "@/components/iris/iris-glyph";

const QUIET_STARTERS = ["What can you help me understand?", "How do wallet transactions work?", EXTERNAL_WALLET_QUESTION];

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
  quiet,
  ready,
  topToken,
  disabled,
  onAsk,
  onOpenWrapped,
}: {
  /** Nothing was found in this wallet, so questions about it would go nowhere. */
  quiet: boolean;
  /** The wallet has been read, and there was something in it. */
  ready: boolean;
  topToken?: string;
  disabled: boolean;
  onAsk: (question: string) => void;
  onOpenWrapped: () => void;
}) {
  const greeting = useGreeting();
  // A different mix for each new chat, so people keep discovering what they can ask.
  const [pick] = useState(() => Math.floor(Math.random() * 60));

  return (
    <>
      <div className="mb-auto pb-6 pt-5">
        <p className="type-body text-text-muted">
          {greeting}
        </p>
        <h1 className="type-title mt-1 text-balance text-text">
          What would you like to know about your money?
        </h1>
        {ready && <p className="type-body mt-1 text-text-muted [@media(max-height:700px)]:hidden">I&apos;ve got your recent wallet activity ready.</p>}
      </div>

      {!quiet && isWrappedWindowOpen() && (
        <button type="button" onClick={onOpenWrapped} className="flex w-full items-center gap-3 rounded-[20px] bg-accent p-3 text-left text-on-accent">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#101010]">
            <IrisGlyph size={32} state="static" />
          </span>
          <span>
            <span className="block text-[16px] font-bold leading-[22px]">Your 2026, through your money.</span>
            <span className="block type-small">Explore my 2026 Wrapped{new Date().getFullYear() === 2026 && " so far"}</span>
          </span>
        </button>
      )}

      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Example questions">
        {(quiet ? QUIET_STARTERS : startersFor(topToken, pick)).map((q) => (
          <li key={q}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAsk(q)}
              className="min-h-11 rounded-[22px] border border-border px-3.5 py-2 text-left type-small text-text disabled:opacity-40"
            >
              {q}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
