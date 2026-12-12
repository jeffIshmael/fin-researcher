"use client";

import { formatMoney } from "@/lib/iris/adapter";
import { SectionHeader } from "@/components/iris/sections/section-header";

// TODO(backend): Replace with real monthly summaries from backend.
const MONTHS = [
  { id: "nov", title: "November in money", received: 310, sent: 245.5 },
  { id: "oct", title: "October in money", received: 290, sent: 280 },
];

export function MyMonthSection({
  currency,
  hideAmounts,
  onOpenWrapped,
  onBack,
}: {
  currency: string;
  hideAmounts: boolean;
  onOpenWrapped: () => void;
  onBack: () => void;
}) {
  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="My month" onBack={onBack} />
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        {MONTHS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={onOpenWrapped}
            className="w-full rounded-[20px] border border-border bg-surface p-4 text-left"
          >
            <p className="type-headline text-text">{m.title}</p>
            <p className="type-small mt-1 text-text-muted tabular-nums">
              Received {formatMoney(m.received, currency, hideAmounts)}, sent {formatMoney(m.sent, currency, hideAmounts)}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

