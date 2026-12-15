"use client";

import type { IrisBlock, PersonItem, TransactionItem } from "@/lib/iris/types";
import { formatFee, formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import { nameFor } from "@/lib/iris/alias";
import { IconArrowDown, IconArrowUp } from "@/components/iris/icons";
import { StatementCard } from "@/components/iris/blocks/statement-cards";

interface BlockCallbacks {
  currency: string;
  hideAmounts: boolean;
  labels: Record<string, string>;
  onExplainTx: (tx: TransactionItem) => void;
  onNamePerson: (address: string) => void;
  onOpenSafety: () => void;
  onAddFunds: () => void;
  onOpenWrapped: () => void;
  onToast: (msg: string) => void;
}

const CARD = "rounded-[20px] bg-surface p-4";

function Amount({ value, hide, className = "" }: { value: number; hide: boolean; className?: string }) {
  return (
    <span className={`tabular-nums ${className}`} aria-label={hide ? "amount hidden" : undefined}>
      {formatMoney(value, "USD", hide)}
    </span>
  );
}

/** A ranked row: name, amount and a bar sized against the biggest row. */
function RankRow({
  label,
  note,
  value,
  max,
  hide,
  first,
  action,
}: {
  label: string;
  note?: string;
  value: number;
  max: number;
  hide: boolean;
  first: boolean;
  action?: React.ReactNode;
}) {
  return (
    <li>
      <div className="flex min-h-8 items-center gap-3">
        <span className="min-w-0 flex-1 truncate type-body text-text">
          {label}
          {note && <span className="type-small text-text-muted"> {note}</span>}
        </span>
        {action}
        <Amount value={value} hide={hide} className={`type-body ${first ? "font-semibold text-text" : "text-text-muted"}`} />
      </div>
      {/* The bar would give the proportions away, so it goes when amounts are hidden. */}
      {!hide && (
        <div
          className={`iris-bar mt-1 h-1.5 rounded-full ${first ? "bg-accent" : "bg-border"}`}
          style={{ width: `${Math.max(3, (value / max) * 100)}%` }}
        />
      )}
    </li>
  );
}

/** Money in against money out, as one bar split between the two. */
export function FlowCard({ received, sent, period, hideAmounts }: { received: number; sent: number; period: string; hideAmounts: boolean }) {
  const total = received + sent;
  const net = received - sent;
  return (
    <div className={CARD}>
      <p className="type-small text-text-muted">{period}</p>
      {!hideAmounts && total > 0 && (
        <div className="mt-3 flex h-2.5 gap-1" aria-hidden>
          {received > 0 && <div className="iris-bar rounded-full bg-in" style={{ flexGrow: received }} />}
          {sent > 0 && <div className="iris-bar rounded-full bg-out" style={{ flexGrow: sent }} />}
        </div>
      )}
      <dl className="mt-3 flex justify-between gap-3">
        <div>
          <dt className="type-small text-text-muted">In</dt>
          <dd className="type-headline text-in">
            <Amount value={received} hide={hideAmounts} />
          </dd>
        </div>
        <div>
          <dt className="type-small text-text-muted">Out</dt>
          <dd className="type-headline text-out">
            <Amount value={sent} hide={hideAmounts} />
          </dd>
        </div>
        <div className="text-right">
          <dt className="type-small text-text-muted">{net >= 0 ? "Kept" : "Over by"}</dt>
          <dd className="type-headline text-text">
            <Amount value={net} hide={hideAmounts} />
          </dd>
        </div>
      </dl>
    </div>
  );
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
  hideAmounts,
  labels,
  onNamePerson,
}: {
  people: PersonItem[];
  hideAmounts: boolean;
  labels: Record<string, string>;
  onNamePerson: (address: string) => void;
}) {
  const max = Math.max(...people.map((p) => p.volume), 0.01);
  return (
    <ul className={`${CARD} space-y-3`}>
      {people.slice(0, 5).map((p, i) => {
        const named = Boolean(labels[p.address.toLowerCase()] || p.label);
        return (
          <RankRow
            key={p.address}
            label={resolvePersonLabel(p.address, p.label, labels)}
            note={p.kind === "app" ? "app" : undefined}
            value={p.volume}
            max={max}
            hide={hideAmounts}
            first={i === 0}
            action={
              !named && p.kind !== "app" ? (
                <button
                  type="button"
                  onClick={() => onNamePerson(p.address)}
                  className="-my-2 min-h-11 shrink-0 px-2 type-small text-accent"
                >
                  Name
                </button>
              ) : undefined
            }
          />
        );
      })}
    </ul>
  );
}

export function BarChartCard({
  title,
  bars,
  caption,
  hideAmounts = false,
  money = true,
}: {
  title: string;
  bars: { label: string; value: number; highlight?: boolean }[];
  caption?: string;
  hideAmounts?: boolean;
  money?: boolean;
}) {
  const max = Math.max(...bars.map((b) => b.value), 0.01);
  // With many bars the numbers would collide, so only the tallest is labelled.
  const peak = bars.findIndex((b) => b.value === max);
  const show = (v: number) => (hideAmounts ? "" : money ? `$${v >= 10 ? Math.round(v) : v.toFixed(v > 0 ? 1 : 0)}` : String(v));

  return (
    <div className={CARD}>
      {title && <p className="type-small text-text-muted">{title}</p>}
      <div className="mt-3 flex h-[132px] items-end gap-2">
        {bars.map((b, i) => (
          <div key={`${b.label}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="whitespace-nowrap type-caption tabular-nums text-text-muted">{bars.length <= 7 || i === peak ? show(b.value) : ""}</span>
            <div
              className={`w-full rounded-[4px] ${b.highlight ? "bg-accent" : "bg-border"}`}
              style={{ height: hideAmounts ? "30%" : `${Math.max(2, (b.value / max) * 82)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {bars.map((b, i) => (
          <span key={`${b.label}-label-${i}`} className="min-w-0 flex-1 text-center type-caption text-text-muted">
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
  hideAmounts,
}: {
  current: { label: string; value: number };
  previous: { label: string; value: number };
  sentence: string;
  hideAmounts: boolean;
}) {
  const max = Math.max(current.value, previous.value, 0.01);
  return (
    <div className={CARD}>
      <p className="type-small text-text-muted">{hideAmounts ? "What you sent" : sentence}</p>
      <ul className="mt-2 space-y-3">
        <RankRow label={current.label} value={current.value} max={max} hide={hideAmounts} first />
        <RankRow label={previous.label} value={previous.value} max={max} hide={hideAmounts} first={false} />
      </ul>
    </div>
  );
}

export function MessageBlockView({ block, cb }: { block: IrisBlock; cb: BlockCallbacks }) {
  switch (block.type) {
    case "text":
      return <p className="type-body text-text">{block.text}</p>;
    case "flow":
      return <FlowCard received={block.received} sent={block.sent} period={block.period} hideAmounts={cb.hideAmounts} />;
    case "breakdown": {
      const max = Math.max(...block.rows.map((r) => r.value), 0.01);
      return (
        <div className={CARD}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="type-small text-text-muted">{block.title}</p>
            {block.total !== null && <Amount value={block.total} hide={cb.hideAmounts} className="type-headline text-text" />}
          </div>
          <ul className="mt-2 space-y-3">
            {block.rows.map((r, i) => (
              <RankRow
                key={`${r.address ?? r.label}-${i}`}
                label={r.address ? nameFor(r.address, cb.labels) : r.label}
                value={r.value}
                max={max}
                hide={cb.hideAmounts}
                first={i === 0}
              />
            ))}
          </ul>
        </div>
      );
    }
    case "fees":
      return (
        <div className={CARD}>
          <p className="type-small text-text-muted">Network fees, {block.period.charAt(0).toLowerCase() + block.period.slice(1)}</p>
          <p className="type-title mt-1 tabular-nums text-text">{formatFee(block.total, cb.hideAmounts)}</p>
          <dl className="mt-3 flex justify-between gap-3 border-t border-border pt-3">
            <div>
              <dt className="type-small text-text-muted">Transactions</dt>
              <dd className="type-body font-semibold tabular-nums text-text">{block.transactions}</dd>
            </div>
            <div>
              <dt className="type-small text-text-muted">Each, on average</dt>
              <dd className="type-body font-semibold tabular-nums text-text">{formatFee(block.average, cb.hideAmounts)}</dd>
            </div>
            {block.percentOfSent !== null && (
              <div className="text-right">
                <dt className="type-small text-text-muted">Of what you sent</dt>
                <dd className="type-body font-semibold tabular-nums text-text">
                  {block.percentOfSent < 0.01 ? "under 0.01%" : `${block.percentOfSent}%`}
                </dd>
              </div>
            )}
          </dl>
        </div>
      );
    case "payments":
      return (
        <ul className={`${CARD} divide-y divide-border !py-1`}>
          {block.items.map((p, i) => (
            <li key={i} className="flex min-h-15 items-center gap-3 py-2.5">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg ${p.direction === "in" ? "text-in" : "text-out"}`}>
                {p.direction === "in" ? <IconArrowDown /> : <IconArrowUp />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate type-body text-text">{resolvePersonLabel(p.address, p.name ?? undefined, cb.labels)}</span>
                <span className="block type-small text-text-muted">
                  {new Date(p.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  {p.swap && ", swap"}
                </span>
              </span>
              <span className="shrink-0 type-body font-semibold tabular-nums text-text">
                {p.usd !== null
                  ? formatMoney(p.usd, "USD", cb.hideAmounts)
                  : cb.hideAmounts
                    ? "••••"
                    : `${p.amount.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${p.token}`}
              </span>
            </li>
          ))}
        </ul>
      );
    case "recurring":
      return (
        <ul className={`${CARD} divide-y divide-border !py-1`}>
          {block.items.map((r, i) => (
            <li key={i} className="flex min-h-15 items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate type-body text-text">{resolvePersonLabel(r.address, r.name ?? undefined, cb.labels)}</span>
                <span className="block type-small text-text-muted">
                  {r.rhythm.charAt(0).toUpperCase() + r.rhythm.slice(1)},{" "}
                  {r.next
                    ? `next around ${new Date(`${r.next}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`
                    : "seems to have stopped"}
                </span>
              </span>
              <span className={`shrink-0 text-right type-body font-semibold tabular-nums ${r.direction === "in" ? "text-in" : "text-text"}`}>
                {!r.sameAmount && <span className="type-small font-medium text-text-muted">about </span>}
                {formatMoney(r.usd, "USD", cb.hideAmounts)}
              </span>
            </li>
          ))}
        </ul>
      );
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
          hideAmounts={cb.hideAmounts}
          labels={cb.labels}
          onNamePerson={cb.onNamePerson}
        />
      );
    case "bar_chart":
      return <BarChartCard title={block.title} bars={block.bars} caption={block.caption} hideAmounts={cb.hideAmounts} />;
    case "comparison":
      return (
        <ComparisonCard
          current={block.current}
          previous={block.previous}
          sentence={block.sentence}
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
      return <StatementCard walletAddress={block.walletAddress} period={block.period} format={block.format} onToast={cb.onToast} />;
    case "low_balance":
      return (
        <div className={CARD}>
          <p className="type-headline text-text">Your AI balance is used up.</p>
          <p className="type-small mt-1 text-text-muted">Add a little to keep asking.</p>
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

