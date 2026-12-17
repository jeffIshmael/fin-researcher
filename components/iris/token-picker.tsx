"use client";

import { useEffect, useRef, useState } from "react";
import { TokenLogo } from "@/components/iris/token-logo";
import { IconCheck, IconChevronDown } from "@/components/iris/icons";

/** A menu of tokens with their logos, which a phone's own menu cannot show. Opens upwards. */
export function TokenPicker<T extends string>({ tokens, value, label, onChange }: { tokens: readonly T[]; value: T; label: string; onChange: (token: T) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        aria-label={`${label}: ${value}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex h-12 items-center gap-2 rounded-[14px] border bg-bg pl-2.5 pr-2 type-body font-semibold text-text ${open ? "border-accent" : "border-border"}`}
      >
        <TokenLogo token={value} size={24} />
        {value}
        <IconChevronDown className={`h-4 w-4 text-text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="iris-block-enter absolute bottom-[calc(100%+8px)] right-0 z-20 w-48 rounded-[18px] border border-border bg-bg p-1.5 shadow-[0_12px_32px_rgb(0_0_0/0.4)]">
          {tokens.map((t) => (
            <li key={t}>
              <button
                type="button"
                aria-pressed={t === value}
                onClick={() => {
                  onChange(t);
                  setOpen(false);
                }}
                className={`flex h-12 w-full items-center gap-3 rounded-[12px] px-2.5 text-left type-body text-text ${t === value ? "bg-surface font-semibold" : ""}`}
              >
                <TokenLogo token={t} size={28} />
                <span className="flex-1">{t}</span>
                {t === value && <IconCheck className="h-5 w-5 text-accent" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
