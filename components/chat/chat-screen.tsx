"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { uid } from "@/lib/utils";
import type { IrisBlock, IrisChatMessage, IrisContext, IrisEvent, TransactionItem } from "@/lib/iris/types";
import type { WalletScan } from "@/lib/iris/scan";
import { askIris, maskAmountsInText } from "@/lib/iris/adapter";
import { humanizeAddresses } from "@/lib/iris/alias";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatHeader } from "@/components/chat/chat-header";
import { ChatHome } from "@/components/chat/chat-home";
import { Markdown } from "@/components/chat/markdown";
import { IconArrowDown } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { MessageBlockView } from "@/components/iris/blocks/message-blocks";

const ANSWER_TIMEOUT_MS = 58_000;

/** Suggestions that follow from what was just shown. */
function followUpsFor(blocks: IrisBlock[]): string[] {
  const has = (t: IrisBlock["type"]) => blocks.some((b) => b.type === t);
  if (has("statement")) return [];
  if (has("recurring")) return ["What's a normal month for me?", "Who do I send the most money to?"];
  if (has("fees")) return ["What were my biggest transactions?", "Where did my money go this month?"];
  if (has("payments")) return ["Get me a statement for this month", "Do I pay anyone regularly?"];
  if (has("people")) return ["Do I pay anyone regularly?", "Have I sent more than last month?"];
  if (has("breakdown")) return ["What were my biggest transactions?", "Get me a statement for this month"];
  if (has("comparison") || has("bar_chart")) return ["Where did my money go this month?", "What were my biggest transactions?"];
  if (has("flow")) return ["Where did it go?", "What were my biggest transactions?", "Roast my spending"];
  return [];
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
const getOnlineSnapshot = () => (typeof navigator !== "undefined" ? navigator.onLine : true);
const getOnlineServerSnapshot = () => true;

export function ChatScreen({
  messages,
  setMessages,
  scan,
  chatId,
  outOfBalance,
  onBalance,
  walletAddress,
  inMiniPay,
  currency,
  language,
  hideAmounts,
  labels,
  onOpenMenu,
  onNewChat,
  onPastChats,
  onExplainTx,
  onNamePerson,
  onOpenSafety,
  onAddFunds,
  onOpenWrapped,
  onToast,
  pendingPrompt,
  onClearPendingPrompt,
}: {
  messages: IrisChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<IrisChatMessage[]>>;
  scan: WalletScan | null;
  chatId: string;
  outOfBalance: boolean;
  /** What is left after an answer. */
  onBalance: (usd: number) => void;
  walletAddress: string;
  inMiniPay: boolean;
  currency: string;
  language: string;
  hideAmounts: boolean;
  labels: Record<string, string>;
  onOpenMenu: () => void;
  onNewChat: () => void;
  onPastChats: () => void;
  onExplainTx: (tx: TransactionItem) => void;
  onNamePerson: (address: string) => void;
  onOpenSafety: () => void;
  onAddFunds: () => void;
  onOpenWrapped: (of?: { wallet: string; year: number }) => void;
  onToast: (msg: string) => void;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
}) {
  const [isAnswering, setIsAnswering] = useState(false);
  const [typing, setTyping] = useState(false);
  const [status, setStatus] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [showLatestPill, setShowLatestPill] = useState(false);
  const online = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, getOnlineServerSnapshot);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const userScrolledUp = useRef(false);

  // Leaving the chat stops an answer in progress.
  useEffect(() => () => abortRef.current?.abort(), []);

  /**
   * Where the conversation should rest: at the bottom, but never so far down that the newest
   * question (or a reply with no question) leaves the top of the screen. The answer starts there.
   */
  const restingPoint = useCallback((el: HTMLElement) => {
    const anchor = el.querySelector<HTMLElement>("[data-anchor]");
    const bottom = el.scrollHeight - el.clientHeight;
    if (!anchor) return bottom;
    const top = anchor.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
    return Math.min(bottom, Math.max(0, top - 4));
  }, []);

  const scrollToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    userScrolledUp.current = false;
    setShowLatestPill(false);
    el.scrollTo({ top: restingPoint(el), behavior: "smooth" });
  }, [restingPoint]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && !userScrolledUp.current) el.scrollTop = messages.length === 0 ? 0 : restingPoint(el);
  }, [messages, isAnswering, streamingText, status, restingPoint]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const away = messages.length > 0 && restingPoint(el) - el.scrollTop > 80;
    userScrolledUp.current = away;
    setShowLatestPill(away);
  }

  /** Plays one streamed answer into the conversation. */
  const play = useCallback(
    async (open: (signal: AbortSignal) => AsyncIterable<IrisEvent>) => {
      const controller = new AbortController();
      abortRef.current = controller;
      let timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, ANSWER_TIMEOUT_MS);

      userScrolledUp.current = false;
      setIsAnswering(true);
      setStatus("Thinking…");
      setStreamingText("");

      let text = "";
      let error = "";
      const blocks: IrisBlock[] = [];

      for await (const ev of open(controller.signal)) {
        if (ev.kind === "token") {
          text += ev.text;
          setStreamingText(text);
        } else if (ev.kind === "reset") {
          text = "";
          setStreamingText("");
        } else if (ev.kind === "status") setStatus(ev.text);
        else if (ev.kind === "block") {
          blocks.push(ev.block);
          // Cards wait for the words, so the answer is always read first.
        } else if (ev.kind === "error") {
          if (ev.code === "no_balance") {
            blocks.push({ type: "low_balance" });
            onBalance(0);
          } else if (ev.code === "confirm_wallet") blocks.push({ type: "confirm_wallet" });
          else error = ev.message;
        } else if (ev.kind === "done" && ev.balanceUsd !== undefined) onBalance(ev.balanceUsd);
      }
      clearTimeout(timeout);
      abortRef.current = null;

      if (timedOut) error = "That took too long. Try again, or ask about a shorter period.";
      const stopped = controller.signal.aborted && !timedOut;
      if (!text && !error && blocks.some((b) => b.type === "statement")) text = "Here's your statement.";
      if (!text && !error && stopped) text = "Okay, I stopped.";
      if (!text && !error && blocks.length === 0) error = "I couldn't finish that answer. Try again in a moment.";

      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          text: [text, error].filter(Boolean).join("\n\n"),
          blocks: blocks.length > 0 ? blocks : undefined,
          followUps: error || stopped ? undefined : followUpsFor(blocks),
          error: error ? true : undefined,
          timestamp: Date.now(),
        },
      ]);
      setIsAnswering(false);
      setStreamingText("");
      setStatus("");
    },
    [setMessages, onBalance],
  );

  const context: IrisContext = { walletAddress, chatId, labels, currency, language };

  function sendQuestion(rawText: string, retryHistory?: IrisChatMessage[]) {
    const text = rawText.trim();
    if (!text || isAnswering) return;

    const history = retryHistory ?? [...messages, { id: uid(), role: "user" as const, text, timestamp: Date.now() }];
    if (outOfBalance) {
      setMessages([...history, { id: uid(), role: "assistant", text: "", blocks: [{ type: "low_balance" }], timestamp: Date.now() }]);
      return;
    }
    setMessages(history);
    void play((signal) => askIris(history, context, signal));
  }

  // A question chosen elsewhere (first scan, menu, transaction sheet) is asked once the chat is on screen.
  const sendRef = useRef(sendQuestion);
  useEffect(() => {
    sendRef.current = sendQuestion;
  });
  useEffect(() => {
    if (!pendingPrompt || isAnswering) return;
    const id = setTimeout(() => {
      onClearPendingPrompt();
      sendRef.current(pendingPrompt);
    }, 0);
    return () => clearTimeout(id);
  }, [pendingPrompt, isAnswering, onClearPendingPrompt]);

  function handleRetry(errMsg: IrisChatMessage) {
    const idx = messages.findIndex((m) => m.id === errMsg.id);
    let lastUser = idx - 1;
    while (lastUser >= 0 && messages[lastUser].role !== "user") lastUser--;
    if (lastUser < 0) return;
    sendQuestion(messages[lastUser].text, messages.slice(0, lastUser + 1));
  }

  const blockCallbacks = {
    walletAddress,
    currency,
    hideAmounts,
    labels,
    onExplainTx,
    onNamePerson,
    onOpenSafety,
    onAddFunds,
    onOpenWrapped,
    onToast,
  };

  const readable = (t: string) => maskAmountsInText(humanizeAddresses(t, labels, walletAddress), hideAmounts);
  const last = messages[messages.length - 1];
  const lastQuestion = messages.findLastIndex((m) => m.role === "user");
  const empty = messages.length === 0 && !isAnswering;
  const eyeState = isAnswering && !streamingText ? "thinking" : typing ? "listening" : "idle";

  return (
    <div className="relative flex h-full flex-col bg-bg">
      <ChatHeader
        showNetwork={!inMiniPay}
        inConversation={messages.length > 0}
        onOpenMenu={onOpenMenu}
        onNewChat={onNewChat}
        onPastChats={onPastChats}
      />

      {!online && (
        <p className="bg-surface px-5 py-2 type-small text-text-muted" role="status">
          You&apos;re offline. I can answer again when you&apos;re back.
        </p>
      )}

      <div ref={scrollRef} onScroll={handleScroll} className={`flex-1 overflow-y-auto overflow-x-hidden px-5 pb-4 ${empty ? "flex flex-col" : ""}`}>
        <div role="log" aria-live="polite" className="space-y-6">
          {messages.map((m, idx) => {
            const prev = messages[idx - 1];
            const isLast = idx === messages.length - 1;
            return (
              <div key={m.id} data-anchor={idx === lastQuestion ? "" : undefined}>
                {prev && m.timestamp - prev.timestamp > 60 * 60 * 1000 && (
                  <p className="pb-6 text-center type-caption text-text-muted">{formatHourGap(m.timestamp)}</p>
                )}
                {m.role === "user" ? (
                  <div className="flex justify-end pt-2">
                    <p className="max-w-[80%] whitespace-pre-wrap rounded-[20px] rounded-br-[6px] bg-bubble px-4 py-2.5 type-chat text-on-bubble [overflow-wrap:anywhere]">
                      {readable(m.text)}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {m.text && (
                      <div className="type-chat text-text">
                        <Markdown>{readable(m.text)}</Markdown>
                      </div>
                    )}
                    {m.blocks?.map((b, bi) => (
                      <div key={bi} className="iris-block-enter">
                        <MessageBlockView block={b} cb={blockCallbacks} />
                      </div>
                    ))}
                    {m.error && isLast && !isAnswering && (
                      <button
                        type="button"
                        onClick={() => handleRetry(m)}
                        className="h-11 rounded-full bg-accent px-5 type-small font-semibold text-on-accent"
                      >
                        Try again
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {streamingText && (
            <div className="type-chat text-text">
              <Markdown>{readable(streamingText)}</Markdown>
            </div>
          )}
        </div>

        {/* The one eye. It stays mounted at the end of the conversation, so it never blinks out between states. */}
        <div className={`flex items-center gap-3 ${empty ? "mt-auto pt-2" : "pt-6"}`}>
          <IrisGlyph size={empty ? 72 : 36} state={eyeState} ariaLabel={isAnswering ? "Iris is thinking" : undefined} />
          {isAnswering && !streamingText && (
            <p key={status} className="iris-block-enter type-chat text-text-muted" role="status">
              {status}
            </p>
          )}
        </div>

        {empty && <ChatHome ready={scan !== null && scan.txCount > 0} quiet={scan !== null && scan.txCount === 0} topToken={scan?.topToken} disabled={!online} onAsk={(q) => sendQuestion(q)} onOpenWrapped={() => onOpenWrapped()} />}

        {!isAnswering && !last?.error && last?.role === "assistant" && last.followUps && last.followUps.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-4">
            {last.followUps.map((q) => (
              <button
                key={q}
                type="button"
                disabled={!online}
                onClick={() => sendQuestion(q)}
                className="min-h-11 rounded-full border border-border px-4 type-small text-text disabled:opacity-40"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      {showLatestPill && (
        <div className="pointer-events-none absolute bottom-24 left-0 right-0 flex justify-center">
          <button
            type="button"
            onClick={scrollToLatest}
            aria-label="Go to the latest message"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-bg text-text"
          >
            <IconArrowDown />
          </button>
        </div>
      )}

      <ChatComposer
        onSend={(t) => sendQuestion(t)}
        onStop={() => abortRef.current?.abort()}
        onTyping={setTyping}
        isAnswering={isAnswering}
        disabled={!online || outOfBalance}
        placeholder={outOfBalance ? "Add funds to ask more" : "Ask me about your money"}
      />
    </div>
  );
}
