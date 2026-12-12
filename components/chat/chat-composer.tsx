"use client";

import { useRef, useState } from "react";
import { LIMITS } from "@/lib/config";
import { IconArrowUp, IconStop } from "@/components/iris/icons";

export function ChatComposer({
  onSend,
  onStop,
  isAnswering,
  disabled,
  placeholder = "Ask about your money",
}: {
  onSend: (text: string) => void;
  onStop: () => void;
  isAnswering: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  function resize() {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    // Max 4 lines (~96px)
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`;
  }

  function submit() {
    const text = value.trim();
    if (!text || disabled || isAnswering) return;
    onSend(text);
    setValue("");
    requestAnimationFrame(resize);
  }

  const canSend = !disabled && !isAnswering && value.trim().length > 0;

  return (
    <div className="shrink-0 border-t border-border bg-bg px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="flex min-h-[48px] items-end gap-2 rounded-[24px] border border-border bg-surface py-1 pl-4 pr-1 focus-within:border-accent">
        <textarea
          ref={ref}
          value={value}
          rows={1}
          disabled={disabled}
          maxLength={LIMITS.maxMessageChars}
          placeholder={placeholder}
          aria-label="Ask about your money"
          onChange={(e) => {
            setValue(e.target.value);
            resize();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          className="max-h-[108px] min-w-0 flex-1 resize-none bg-transparent py-2.5 type-body text-text outline-none placeholder:text-text-muted disabled:opacity-50"
        />
        {isAnswering ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop"
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent"
          >
            <IconStop />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label="Send"
            className={`mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              canSend ? "bg-accent text-on-accent" : "bg-bg text-text-muted"
            }`}
          >
            <IconArrowUp />
          </button>
        )}
      </div>
    </div>
  );
}
