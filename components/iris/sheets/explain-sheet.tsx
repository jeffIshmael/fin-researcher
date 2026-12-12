"use client";

import { ORIGIN_LABELS, type TransactionItem } from "@/lib/iris/types";
import { formatMoney, maskAmountsInText, resolvePersonLabel } from "@/lib/iris/adapter";
import { shortenHex } from "@/lib/utils";
import { IconArrowDown, IconArrowUp } from "@/components/iris/icons";
import { BottomSheet } from "@/components/iris/sheets/bottom-sheet";

export function ExplainSheet({
  tx,
  labels,
  currency,
  hideAmounts,
  onClose,
  onAskIris,
}: {
  tx: TransactionItem | null;
  labels: Record<string, string>;
  currency: string;
  hideAmounts: boolean;
  onClose: () => void;
  onAskIris: (tx: TransactionItem) => void;
}) {
  if (!tx) return null;

  const personLabel = resolvePersonLabel(tx.counterpartyAddress, tx.counterpartyLabel, labels);
  const signedAmount = tx.direction === "in" ? tx.amount : -tx.amount;
  const amountStr = formatMoney(signedAmount, currency, hideAmounts, true);
  const explanation = maskAmountsInText(
    tx.explanation ??
      (tx.direction === "in"
        ? `You received ${formatMoney(tx.amount, currency)} from ${personLabel}. The network fee was ${tx.networkFee ?? "under 1 cent"}.`
        : `You sent ${formatMoney(tx.amount, currency)} to ${personLabel}. The network fee was ${tx.networkFee ?? "under 1 cent"}.`),
    hideAmounts,
  );
  const originText = ORIGIN_LABELS[tx.origin ?? "observed"];

  return (
    <BottomSheet open={Boolean(tx)} onClose={onClose} title="Transaction details">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg text-accent">
            {tx.direction === "in" ? <IconArrowDown /> : <IconArrowUp />}
          </span>
          <div className="min-w-0">
            <p className="type-headline truncate">{personLabel}</p>
            <p className="type-caption text-text-muted">{tx.time}</p>
          </div>
        </div>
        <p
          className={`type-title tabular-nums shrink-0 ${tx.direction === "in" ? "text-in" : "text-out"}`}
          aria-label={hideAmounts ? "amount hidden" : undefined}
        >
          {amountStr}
        </p>
      </div>

      <p className="type-body mt-4 text-text">{explanation}</p>

      <details className="mt-4 rounded-[12px] border border-border bg-bg px-3.5 py-3">
        <summary className="type-small cursor-pointer list-none text-text-muted">Details</summary>
        <dl className="mt-3 space-y-2 type-small">
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">When</dt>
            <dd className="text-text">{tx.time}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Network fee</dt>
            <dd className="text-text">{tx.networkFee ?? "Under 1 cent"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Reference</dt>
            <dd className="font-mono text-text-muted">{shortenHex(tx.hash)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-text-muted">Source</dt>
            <dd className="type-caption rounded-full border border-border px-2.5 py-0.5 text-text-muted">
              {originText}
            </dd>
          </div>
          {tx.limitations && tx.limitations.length > 0 && (
            <div className="pt-1 border-t border-border">
              <dt className="type-caption text-text-muted">What Iris isn&apos;t sure about</dt>
              <dd className="type-caption mt-0.5 text-text">{tx.limitations.join(", ")}</dd>
            </div>
          )}
        </dl>
      </details>

      <div className="mt-5 flex flex-col gap-2">
        <button
          onClick={() => {
            onClose();
            onAskIris(tx);
          }}
          className="h-[52px] w-full rounded-[16px] bg-accent type-body font-semibold text-on-accent"
        >
          Ask Iris about this
        </button>
        <button
          onClick={onClose}
          className="h-11 w-full rounded-[16px] border border-border bg-bg type-small text-text"
        >
          Close
        </button>
      </div>
    </BottomSheet>
  );
}

