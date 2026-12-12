"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { uid } from "@/lib/utils";
import type { IrisBlock, IrisChatMessage, MoneyWeather, TransactionItem } from "@/lib/iris/types";
import { askIris, isWrappedWindowOpen, maskAmountsInText } from "@/lib/iris/adapter";
import { DEFAULT_WALLET_ADDRESS } from "@/lib/iris/mock-data";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatHeader } from "@/components/chat/chat-header";
import { Markdown } from "@/components/chat/markdown";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { MessageBlockView, StatTilesCard, WrappedTeaserCard } from "@/components/iris/blocks/message-blocks";

const STARTING_CHIPS = [
  "Where did my money go?",
  "Who do I send to most?",
  "Is my wallet safe?",
  "Show my 2026 Wrapped",
];

const FOLLOW_UP_CHIPS = ["Who did I pay most?", "Show my last 30 days", "Check my wallet safety"];

const LOADING_STATUSES = [
  "Looking at your recent activity…",
  "Adding things up…",
  "Writing it out in plain words…",
];

function getGreetingByTime(): string {
  if (typeof window === "undefined") return "Good day.";
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}

function formatHourGap(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

const getOnlineServerSnapshot = () => true;

export function ChatScreen({
  messages,
  setMessages,
  weather,
  balanceUsd,
  currency,
  language,
  hideAmounts,
  theme,
  labels,
  wrappedDismissed,
  onToggleHideAmounts,
  onToggleTheme,
  onOpenMenu,
  onExplainTx,
  onNamePerson,
  onOpenSafety,
  onAddFunds,
  onOpenWrapped,
  onDismissWrapped,
  onToast,
  pendingPrompt,
  onClearPendingPrompt,
}: {
  messages: IrisChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<IrisChatMessage[]>>;
  weather: MoneyWeather;
  balanceUsd: number;
  currency: string;
  language: string;
  hideAmounts: boolean;
  theme: "dark" | "light";
  labels: Record<string, string>;
  wrappedDismissed: boolean;
  onToggleHideAmounts: () => void;
  onToggleTheme: () => void;
  onOpenMenu: () => void;
  onExplainTx: (tx: TransactionItem) => void;
  onNamePerson: (address: string) => void;
  onOpenSafety: () => void;
  onAddFunds: () => void;
  onOpenWrapped: () => void;
  onDismissWrapped: () => void;
  onToast: (msg: string) => void;
  pendingPrompt?: string | null;
  onClearPendingPrompt?: () => void;
}) {
  const [isAnswering, setIsAnswering] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [streamingBlocks, setStreamingBlocks] = useState<IrisBlock[]>([]);
  const [statusIndex, setStatusIndex] = useState(0);
  const [stillWorking, setStillWorking] = useState(false);
  const online = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, getOnlineServerSnapshot);
  const [showLatestPill, setShowLatestPill] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const userScrolledUp = useRef(false);

  // Cycle loading statuses every 2.4s while waiting for first token
  useEffect(() => {
    if (!isAnswering || streamingText.length > 0) return;
    const interval = setInterval(() => {
      setStatusIndex((i) => (i + 1) % LOADING_STATUSES.length);
    }, 2400);
    const slowTimer = setTimeout(() => setStillWorking(true), 12000);
    return () => {
      clearInterval(interval);
      clearTimeout(slowTimer);
    };
  }, [isAnswering, streamingText]);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    userScrolledUp.current = false;
    setShowLatestPill(false);
  }, []);

  useEffect(() => {
    if (!userScrolledUp.current) {
      scrollToBottom();
    }
  }, [messages, isAnswering, streamingText, streamingBlocks, scrollToBottom]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const away = distanceFromBottom > 80;
    userScrolledUp.current = away;
    setShowLatestPill(away);
  }

  const sendQuestion = useCallback(
    async (rawText: string, retryHistory?: IrisChatMessage[]) => {
      const text = rawText.trim();
      if (!text || isAnswering) return;

      if (/2026 wrapped|show my.*wrapped/i.test(text)) {
        onOpenWrapped();
        return;
      }

      if (balanceUsd <= 0) {
        const userMsg: IrisChatMessage = { id: uid(), role: "user", text, timestamp: Date.now() };
        const lowMsg: IrisChatMessage = {
          id: uid(),
          role: "assistant",
          text: "",
          blocks: [{ type: "low_balance" }],
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, userMsg, lowMsg]);
        return;
      }

      const baseHistory = retryHistory ?? [...messages, { id: uid(), role: "user" as const, text, timestamp: Date.now() }];
      if (!retryHistory) {
        setMessages(baseHistory);
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setStatusIndex(0);
      setStillWorking(false);
      setIsAnswering(true);
      setStreamingText("");
      setStreamingBlocks([]);

      const timeoutId = setTimeout(() => controller.abort(), 40000);

      let accText = "";
      const accBlocks: IrisBlock[] = [];
      let hadError: string | null = null;

      try {
        for await (const ev of askIris(
          baseHistory,
          { walletAddress: DEFAULT_WALLET_ADDRESS, labels, currency, language },
          controller.signal,
        )) {
          if (ev.kind === "token") {
            accText += ev.text;
            setStreamingText(accText);
          } else if (ev.kind === "block") {
            accBlocks.push(ev.block);
            setStreamingBlocks([...accBlocks]);
          } else if (ev.kind === "error") {
            hadError = ev.message;
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          hadError = "I couldn't get that answer. Check your connection and try again.";
        }
      } finally {
        clearTimeout(timeoutId);
      }

      if (controller.signal.aborted && !hadError && !accText) {
        // User pressed Stop or 40s timeout
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            text: "Stopped.",
            timestamp: Date.now(),
          },
        ]);
      } else if (hadError) {
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            text: accText ? `${accText}\n\n${hadError}` : hadError,
            blocks: accBlocks.length > 0 ? accBlocks : undefined,
            error: true,
            timestamp: Date.now(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            text: accText,
            blocks: accBlocks.length > 0 ? accBlocks : undefined,
            followUps: FOLLOW_UP_CHIPS,
            timestamp: Date.now(),
          },
        ]);
      }

      setIsAnswering(false);
      setStreamingText("");
      setStreamingBlocks([]);
      abortRef.current = null;
    },
    [isAnswering, balanceUsd, messages, setMessages, labels, currency, language, onOpenWrapped],
  );

  useEffect(() => {
    if (!pendingPrompt || !onClearPendingPrompt) return;
    const q = pendingPrompt;
    const id = setTimeout(() => {
      onClearPendingPrompt();
      void sendQuestion(q);
    }, 0);
    return () => clearTimeout(id);
  }, [pendingPrompt, onClearPendingPrompt, sendQuestion]);

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleRetry(errMsg: IrisChatMessage) {
    const idx = messages.findIndex((m) => m.id === errMsg.id);
    if (idx <= 0) return;
    const history = messages.slice(0, idx);
    const lastUser = [...history].reverse().find((m) => m.role === "user");
    setMessages(history);
    if (lastUser) {
      void sendQuestion(lastUser.text, history);
    }
  }

  const showWrappedTeaser = typeof window !== "undefined" && isWrappedWindowOpen() && !wrappedDismissed;
  const blockCallbacks = {
    currency,
    hideAmounts,
    labels,
    onExplainTx,
    onNamePerson,
    onOpenSafety,
    onAddFunds,
    onOpenWrapped,
    onDismissWrapped,
    onToast,
  };

  return (
    <div className="relative flex h-full flex-col bg-bg">
      <ChatHeader
        hideAmounts={hideAmounts}
        theme={theme}
        onToggleHideAmounts={onToggleHideAmounts}
        onToggleTheme={onToggleTheme}
        onOpenMenu={onOpenMenu}
      />

      {!online && (
        <div className="border-b border-border bg-surface px-4 py-2 type-small text-text-muted">
          You&apos;re offline. Showing what I last saw.
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-4 py-4"
      >
        {/* First message of session */}
        <div className="space-y-3">
          <p className="type-title text-text">{getGreetingByTime()}</p>

          <StatTilesCard
            tiles={[
              { label: "Received (Past 7d)", value: weather.received7d, currency, tone: "in" },
              { label: "Sent (Past 7d)", value: weather.sent7d, currency, tone: "out" },
            ]}
            currency={currency}
            hideAmounts={hideAmounts}
          />

          {showWrappedTeaser && (
            <WrappedTeaserCard onOpen={onOpenWrapped} onDismiss={onDismissWrapped} />
          )}

          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {STARTING_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isAnswering || !online}
                  onClick={() => void sendQuestion(chip)}
                  className="min-h-[36px] rounded-full border border-border bg-transparent px-3.5 py-1.5 type-small text-text active:bg-surface disabled:opacity-40"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Conversation messages */}
        {messages.map((m, idx) => {
          const prev = idx > 0 ? messages[idx - 1] : null;
          const showTime = prev && m.timestamp - prev.timestamp > 60 * 60 * 1000;

          return (
            <div key={m.id} className="space-y-3">
              {showTime && (
                <p className="type-caption text-center text-text-muted">{formatHourGap(m.timestamp)}</p>
              )}

              {m.role === "user" ? (
                <div className="flex justify-end">
                  <p className="max-w-[82%] whitespace-pre-wrap rounded-[20px] rounded-br-[6px] bg-surface px-4 py-2.5 type-body text-text [overflow-wrap:anywhere]">
                    {m.text}
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2.5">
                  <IrisGlyph size={24} state="static" surface="bg" className="mt-0.5" />
                  <div className="min-w-0 flex-1 space-y-3">
                    {m.text && (
                      <div className="type-body text-text">
                        <Markdown>{maskAmountsInText(m.text, hideAmounts)}</Markdown>
                      </div>
                    )}

                    {m.blocks?.map((b, bi) => (
                      <div key={bi} className="iris-block-enter">
                        <MessageBlockView block={b} cb={blockCallbacks} />
                      </div>
                    ))}

                    {m.error && (
                      <button
                        type="button"
                        onClick={() => handleRetry(m)}
                        className="h-11 rounded-[16px] bg-accent px-5 type-small font-semibold text-on-accent"
                      >
                        Try again
                      </button>
                    )}

                    {!m.error && m.followUps && idx === messages.length - 1 && !isAnswering && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {m.followUps.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => void sendQuestion(chip)}
                            className="min-h-[36px] rounded-full border border-border bg-transparent px-3.5 py-1.5 type-small text-text active:bg-surface"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Waiting / streaming state */}
        {isAnswering && (
          <div className="flex items-start gap-2.5">
            {streamingText.length === 0 ? (
              <>
                <IrisGlyph size={28} state="thinking" surface="bg" ariaLabel="Iris is thinking" />
                <div className="min-w-0 flex-1 space-y-3 pt-1">
                  <p className="type-small text-text-muted">
                    {LOADING_STATUSES[statusIndex]}
                    {stillWorking ? " Still working on it…" : ""}
                  </p>
                  <div className="iris-skeleton h-[72px] w-full rounded-[20px]" />
                </div>
              </>
            ) : (
              <>
                <IrisGlyph size={24} state="static" surface="bg" className="mt-0.5" />
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="type-body text-text">
                    <Markdown>{maskAmountsInText(streamingText, hideAmounts)}</Markdown>
                    <span className="iris-caret" aria-hidden />
                  </div>
                  {streamingBlocks.map((b, bi) => (
                    <div key={bi} className="iris-block-enter">
                      <MessageBlockView block={b} cb={blockCallbacks} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showLatestPill && (
        <div className="pointer-events-none absolute bottom-20 left-0 right-0 flex justify-center">
          <button
            type="button"
            onClick={scrollToBottom}
            className="pointer-events-auto h-9 rounded-full border border-border bg-surface px-4 type-small text-text"
          >
            Latest
          </button>
        </div>
      )}

      <ChatComposer
        onSend={(t) => void sendQuestion(t)}
        onStop={handleStop}
        isAnswering={isAnswering}
        disabled={!online || balanceUsd <= 0}
        placeholder={balanceUsd <= 0 ? "Add funds to ask more" : "Ask about your money"}
      />
    </div>
  );
}
