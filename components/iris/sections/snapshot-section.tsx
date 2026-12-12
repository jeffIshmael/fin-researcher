"use client";

import { useState } from "react";
import type { SnapshotData } from "@/lib/iris/types";
import { formatMoney } from "@/lib/iris/adapter";
import { BarChartCard, ComparisonCard, StatTilesCard } from "@/components/iris/blocks/message-blocks";
import { SectionHeader } from "@/components/iris/sections/section-header";

const PERIODS = [
  { id: 7, label: "7 days" },
  { id: 30, label: "30 days" },
  { id: 90, label: "90 days" },
] as const;

export function SnapshotSection({
  data,
  currency,
  hideAmounts,
  onBack,
}: {
  data: SnapshotData;
  currency: string;
  hideAmounts: boolean;
  onBack: () => void;
}) {
  const [period, setPeriod] = useState<7 | 30 | 90>(30);
  const scale = period === 7 ? 0.25 : period === 90 ? 2.8 : 1;
  const received = Math.round(data.received * scale * 100) / 100;
  const sent = Math.round(data.sent * scale * 100) / 100;

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Analytics" onBack={onBack} />
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`h-9 rounded-full border px-3.5 type-small ${
                period === p.id ? "border-accent bg-surface text-accent" : "border-border text-text"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div>
          <p className="type-caption text-text-muted">Total value</p>
          <p className="type-display mt-1 tabular-nums text-text" aria-label={hideAmounts ? "amount hidden" : undefined}>
            {formatMoney(data.totalUsd, currency, hideAmounts)}
          </p>
        </div>

        <StatTilesCard
          tiles={[
            { label: "Received", value: received, currency, tone: "in" },
            { label: "Sent", value: sent, currency, tone: "out" },
          ]}
          currency={currency}
          hideAmounts={hideAmounts}
        />

        <BarChartCard
          title="Net flow"
          bars={data.dailyBars}
          caption={`Activity over the last ${period} days.`}
        />

        <ComparisonCard
          current={{ label: "This month", value: data.sent }}
          previous={{ label: "Last month", value: data.previousOutflow }}
          sentence={data.comparisonSentence}
          currency={currency}
          hideAmounts={hideAmounts}
        />

        <div className="rounded-[20px] border border-border bg-surface p-4">
          <p className="type-headline text-text">Tokens</p>
          <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-bg">
            {data.tokens.map((t, idx) => (
              <div
                key={t.symbol}
                style={{ width: `${t.pct}%` }}
                className={idx === 0 ? "bg-accent" : idx === 1 ? "bg-accent-2" : "bg-border"}
              />
            ))}
          </div>
          <ul className="mt-3 space-y-2">
            {data.tokens.map((t, idx) => (
              <li key={t.symbol} className="flex items-center justify-between type-small">
                <span className="flex items-center gap-2 text-text">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      idx === 0 ? "bg-accent" : idx === 1 ? "bg-accent-2" : "bg-border"
                    }`}
                  />
                  {t.symbol}
                </span>
                <span className="tabular-nums text-text-muted">
                  {t.pct}% · {formatMoney(t.amountUsd, currency, hideAmounts)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

