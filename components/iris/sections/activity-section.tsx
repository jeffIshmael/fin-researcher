"use client";

import type { TransactionItem } from "@/lib/iris/types";
import { TransactionRowCard } from "@/components/iris/blocks/message-blocks";
import { SectionHeader } from "@/components/iris/sections/section-header";

export function ActivitySection({
  items,
  labels,
  currency,
  hideAmounts,
  onExplainTx,
  onBack,
}: {
  items: TransactionItem[];
  labels: Record<string, string>;
  currency: string;
  hideAmounts: boolean;
  onExplainTx: (tx: TransactionItem) => void;
  onBack: () => void;
}) {
  const groups = new Map<string, TransactionItem[]>();
  for (const item of items) {
    const group = item.dateGroup ?? "Recent";
    const list = groups.get(group) ?? [];
    list.push(item);
    groups.set(group, list);
  }

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Activity" onBack={onBack} />
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        {items.length === 0 ? (
          <div className="rounded-[20px] border border-border bg-surface p-4">
            <p className="type-body text-text-muted">
              Nothing to show yet. Once you send or receive money, I&apos;ll start explaining it.
            </p>
          </div>
        ) : (
          [...groups.entries()].map(([group, txs]) => (
            <div key={group} className="space-y-2.5">
              <p className="type-small text-text-muted">{group}</p>
              <div className="space-y-2.5">
                {txs.map((tx) => (
                  <TransactionRowCard
                    key={tx.hash}
                    tx={tx}
                    currency={currency}
                    hideAmounts={hideAmounts}
                    labels={labels}
                    onExplain={onExplainTx}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

