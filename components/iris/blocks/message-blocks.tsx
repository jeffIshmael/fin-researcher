"use client";

import type { IrisBlock, PersonItem, TransactionItem } from "@/lib/iris/types";
import { formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import { IconArrowDown, IconArrowUp, IconClose, IconDocument } from "@/components/iris/icons";

interface BlockCallbacks {
  currency: string;
  hideAmounts: boolean;
  labels: Record<string, string>;
  onExplainTx: (tx: TransactionItem) => void;
  onNamePerson: (address: string) => void;
  onOpenSafety: () => void;
  onAddFunds: () => void;
  onOpenWrapped: () => void;
  onDismissWrapped?: () => void;
  onToast: (msg: string) => void;
}

export function StatTilesCard({
  tiles,
  currency,
  hideAmounts,
}: {
  tiles: { label: string; value: number; currency: string; tone?: "in" | "out" | "neutral" }[];
  currency: string;
  hideAmounts: boolean;
}) {
  return (
    <div className={`grid gap-2 ${tiles.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {tiles.map((t) => {
        const toneClass = t.tone === "in" ? "text-in" : t.tone === "out" ? "text-out" : "text-text";
        const signed = t.tone === "in" ? Math.abs(t.value) : t.tone === "out" ? -Math.abs(t.value) : t.value;
        return (
          <div key={t.label} className="rounded-[12px] border border-border bg-surface p-3.5">
            <p className="type-caption text-text-muted">{t.label}</p>
            <p
              className={`type-title mt-1 tabular-nums ${toneClass}`}
              aria-label={hideAmounts ? "amount hidden" : undefined}
            >
              {formatMoney(signed, t.currency || currency, hideAmounts, t.tone === "in" || t.tone === "out")}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function TransactionRowCard({
  tx,
  currency,
  hideAmounts,
  labels,
  onExplain,
}: {
  tx: TransactionItem;
  currency: string;
  hideAmounts: boolean;
  labels: Record<string, string>;
  onExplain: (tx: TransactionItem) => void;
}) {
  const personLabel = resolvePersonLabel(tx.counterpartyAddress, tx.counterpartyLabel, labels);
  const signed = tx.direction === "in" ? tx.amount : -tx.amount;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onExplain(tx)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onExplain(tx);
        }
      }}
      className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 rounded-[20px] border border-border bg-surface p-4 text-left"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg text-accent">
        {tx.direction === "in" ? <IconArrowDown /> : <IconArrowUp />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`type-body font-semibold tabular-nums ${tx.direction === "in" ? "text-in" : "text-out"}`}
          aria-label={hideAmounts ? "amount hidden" : undefined}
        >
          {tx.direction === "in" ? "Received " : "Sent "}
          {formatMoney(signed, tx.currency || currency, hideAmounts, false)}
        </p>
        <p className="type-small truncate text-text-muted">
          {tx.time}, {personLabel}
        </p>
      </div>
      <span className="shrink-0 rounded-full border border-border px-3 py-1.5 type-small text-accent">
        Explain
      </span>
    </div>
  );
}

export function PeopleCard({
  people,
  currency,
  hideAmounts,
  labels,
  onNamePerson,
}: {
  people: PersonItem[];
  currency: string;
  hideAmounts: boolean;
  labels: Record<string, string>;
  onNamePerson: (address: string) => void;
}) {
  return (
    <div className="rounded-[20px] border border-border bg-surface p-4">
      <ul className="divide-y divide-border">
        {people.slice(0, 5).map((p) => {
          const label = resolvePersonLabel(p.address, p.label, labels);
          const isUnnamed = label === "New contact";
          const initial = label.charAt(0).toUpperCase();
          return (
            <li key={p.address} className="flex min-h-[52px] items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg type-small font-semibold text-accent">
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="type-body truncate text-text">{label}</p>
                {p.isService && <p className="type-caption text-text-muted">Service</p>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {isUnnamed && (
                  <button
                    type="button"
                    onClick={() => onNamePerson(p.address)}
                    className="min-h-[44px] px-1 type-small text-accent-2"
                  >
                    Name
                  </button>
                )}
                <span
                  className="type-body tabular-nums text-text"
                  aria-label={hideAmounts ? "amount hidden" : undefined}
                >
                  {formatMoney(p.volume, currency, hideAmounts)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BarChartCard({
  title,
  bars,
  caption,
}: {
  title: string;
  bars: { label: string; value: number; highlight?: boolean }[];
  caption?: string;
}) {
  const max = Math.max(...bars.map((b) => b.value), 1);

  return (
    <div className="rounded-[20px] border border-border bg-surface p-4">
      <p className="type-headline text-text">{title}</p>
      <div className="mt-4 flex h-[140px] items-end gap-2 border-b border-border pb-2">
        {bars.map((b, idx) => {
          const pct = Math.max(8, Math.round((b.value / max) * 100));
          return (
            <div key={`${b.label}-${idx}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div
                className={`w-full rounded-t-[4px] ${b.highlight ? "bg-accent" : "bg-accent-2"}`}
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-2">
        {bars.map((b, idx) => (
          <span key={`${b.label}-lbl-${idx}`} className="flex-1 text-center type-caption text-text-muted">
            {b.label}
          </span>
        ))}
      </div>
      {caption && <p className="type-small mt-3 text-text-muted">{caption}</p>}
    </div>
  );
}

export function ComparisonCard({
  current,
  previous,
  sentence,
  currency,
  hideAmounts,
}: {
  current: { label: string; value: number };
  previous: { label: string; value: number };
  sentence: string;
  currency: string;
  hideAmounts: boolean;
}) {
  return (
    <div className="rounded-[20px] border border-border bg-surface p-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="type-caption text-text-muted">{current.label}</p>
          <p className="type-title mt-1 tabular-nums text-text" aria-label={hideAmounts ? "amount hidden" : undefined}>
            {formatMoney(current.value, currency, hideAmounts)}
          </p>
        </div>
        <div>
          <p className="type-caption text-text-muted">{previous.label}</p>
          <p className="type-title mt-1 tabular-nums text-text-muted" aria-label={hideAmounts ? "amount hidden" : undefined}>
            {formatMoney(previous.value, currency, hideAmounts)}
          </p>
        </div>
      </div>
      <p className="type-body mt-3 text-text">{sentence}</p>
    </div>
  );
}

export function WrappedTeaserCard({
  onOpen,
  onDismiss,
}: {
  onOpen: () => void;
  onDismiss?: () => void;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-[20px] border border-accent/40 bg-surface p-4"
      style={{
        backgroundImage:
          "radial-gradient(circle at 92% 18%, color-mix(in srgb, var(--accent) 22%, transparent) 0%, transparent 48%), radial-gradient(circle at 12% 88%, color-mix(in srgb, var(--accent-2) 16%, transparent) 0%, transparent 42%), repeating-linear-gradient(135deg, color-mix(in srgb, var(--accent) 6%, transparent) 0px, color-mix(in srgb, var(--accent) 6%, transparent) 2px, transparent 2px, transparent 14px)",
      }}
    >
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide 2026 Wrapped teaser"
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-text-muted"
        >
          <IconClose />
        </button>
      )}
      <div className="pr-8">
        <p className="type-headline text-text">Your 2026 Wrapped is ready</p>
        <p className="type-small mt-0.5 text-text-muted">See your year in money.</p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-3 h-11 rounded-[16px] bg-accent px-4 type-small font-semibold text-on-accent"
        >
          Open
        </button>
      </div>
    </div>
  );
}

export function MessageBlockView({ block, cb }: { block: IrisBlock; cb: BlockCallbacks }) {
  switch (block.type) {
    case "text":
      return <p className="type-body text-text">{block.text}</p>;
    case "stat_tiles":
      return <StatTilesCard tiles={block.tiles} currency={cb.currency} hideAmounts={cb.hideAmounts} />;
    case "transaction":
      return (
        <TransactionRowCard
          tx={block}
          currency={cb.currency}
          hideAmounts={cb.hideAmounts}
          labels={cb.labels}
          onExplain={cb.onExplainTx}
        />
      );
    case "people":
      return (
        <PeopleCard
          people={block.people}
          currency={cb.currency}
          hideAmounts={cb.hideAmounts}
          labels={cb.labels}
          onNamePerson={cb.onNamePerson}
        />
      );
    case "bar_chart":
      return <BarChartCard title={block.title} bars={block.bars} caption={block.caption} />;
    case "comparison":
      return (
        <ComparisonCard
          current={block.current}
          previous={block.previous}
          sentence={block.sentence}
          currency={cb.currency}
          hideAmounts={cb.hideAmounts}
        />
      );
    case "safety_alert":
      return (
        <div className="rounded-[20px] border border-danger bg-surface p-4">
          <p className="type-headline text-text">{block.title}</p>
          <p className="type-small mt-1 text-text-muted">{block.body}</p>
          <button
            type="button"
            onClick={cb.onOpenSafety}
            className="mt-3 h-11 rounded-[16px] border border-border bg-bg px-4 type-small text-text"
          >
            Review
          </button>
        </div>
      );
    case "statement":
      return (
        <div className="rounded-[20px] border border-border bg-surface p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg text-accent-2">
              <IconDocument />
            </span>
            <div className="min-w-0 flex-1">
              <p className="type-body font-semibold text-text">Statement, {block.period}</p>
              <p className="type-caption text-text-muted">{block.format.toUpperCase()}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <a
              href={block.url}
              download={`iris-statement.${block.format}`}
              className="flex h-11 flex-1 items-center justify-center rounded-[16px] bg-accent type-small font-semibold text-on-accent"
            >
              Download
            </a>
            <button
              type="button"
              onClick={async () => {
                if (typeof navigator !== "undefined" && navigator.share) {
                  try {
                    await navigator.share({ title: `Statement, ${block.period}`, url: block.url });
                    return;
                  } catch {
                    /* fallback */
                  }
                }
                cb.onToast("Couldn't share. Saved to your downloads instead.");
              }}
              className="h-11 flex-1 rounded-[16px] border border-border bg-bg type-small text-text"
            >
              Share
            </button>
          </div>
        </div>
      );
    case "low_balance":
      return (
        <div className="rounded-[20px] border border-border bg-surface p-4">
          <p className="type-headline text-text">You&apos;re running low</p>
          <p className="type-small mt-1 text-text-muted">Add funds to keep asking questions.</p>
          <button
            type="button"
            onClick={cb.onAddFunds}
            className="mt-3 h-11 rounded-[16px] bg-accent px-4 type-small font-semibold text-on-accent"
          >
            Add funds
          </button>
        </div>
      );
  }
}

