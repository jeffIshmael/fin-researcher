"use client";

import { useRef, type ReactNode } from "react";

/** The frame shared by onboarding and results: swipeable content, dots and one main button. */
export function Pages({
  index,
  count,
  onIndex,
  button,
  onButton,
  secondary,
  children,
}: {
  index: number;
  count: number;
  onIndex: (next: number) => void;
  button: string;
  onButton: () => void;
  secondary?: { label: string; onClick: () => void };
  children: ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const from = start.current;
        start.current = null;
        if (!from) return;
        const dx = e.clientX - from.x;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(e.clientY - from.y)) return;
        const next = index + (dx < 0 ? 1 : -1);
        if (next >= 0 && next < count) onIndex(next);
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      className="flex h-full touch-pan-y select-none flex-col bg-bg px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]"
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-8">{children}</div>
      <div className="flex shrink-0 items-center gap-5">
        {count > 1 && !secondary && (
          <div className="flex items-center gap-1.5" role="img" aria-label={`${index + 1} of ${count}`}>
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full transition-colors ${i === index ? "bg-accent" : "bg-border"}`} />
            ))}
          </div>
        )}
        <button type="button" onClick={onButton} className="h-14 flex-1 rounded-full bg-accent type-body font-semibold text-on-accent">
          {button}
        </button>
      </div>
      {secondary && (
        <button type="button" onClick={secondary.onClick} className="mt-1 h-12 w-full shrink-0 type-small text-text-muted">
          {secondary.label}
        </button>
      )}
    </div>
  );
}
