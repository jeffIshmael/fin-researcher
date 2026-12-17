"use client";

import { useMemo } from "react";
import { IrisChart } from "@/components/iris/iris-chart";
import { IconSwap } from "@/components/iris/icons";
import { TokenLogo } from "@/components/iris/token-logo";
import { AskIris, Heading, Page, type PageProps } from "@/components/iris/sections/page";
import { formatMoney } from "@/lib/iris/adapter";
import { formatAmount, tokenColor } from "@/lib/iris/tokens";
import type { Activity } from "@/lib/iris/use-activity";
import { swapPairsOf, tokenUseOf } from "@/lib/wallet-data/explore";

function Tokens({ activity, hideAmounts, onAsk }: PageProps & { activity: Activity }) {
  const { ledger, holdings } = activity;
  const uses = useMemo(() => tokenUseOf(ledger), [ledger]);
  const swaps = useMemo(() => swapPairsOf(ledger), [ledger]);
  const held = holdings?.tokens ?? [];
  const worth = held.reduce((s, t) => s + (t.usd ?? 0), 0);
  const moved = uses.reduce((s, t) => s + t.moved, 0);
  const favourite = uses[0];
  const money = (n: number) => formatMoney(n, "USD", hideAmounts);
  const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

  return (
    <>
      {holdings === null ? (
        <p className="rounded-[20px] bg-surface p-4 type-body text-text-muted">I couldn&apos;t read what you hold just now. Come back in a moment.</p>
      ) : held.length === 0 ? (
        <h2 className="type-title text-balance text-text">You aren&apos;t holding any tokens I recognise right now.</h2>
      ) : (
        <>
          <div className="mx-auto w-full max-w-[220px]">
            <IrisChart
              parts={worth > 0 ? held.map((t) => ({ share: (t.usd ?? 0) / worth, color: tokenColor(t.token) })) : []}
              center={money(worth)}
              caption="you hold"
              label={`You hold ${money(worth)}`}
            />
          </div>
          <ul className="mt-4 divide-y divide-border rounded-[20px] bg-surface px-4">
            {held.map((t) => (
              <li key={t.token} className="flex min-h-15 items-center gap-3 py-2.5">
                {/* The bar is the token's colour in the ring above. */}
                <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: tokenColor(t.token) }} aria-hidden />
                <TokenLogo token={t.token} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block type-body font-semibold text-text">{t.token}</span>
                  <span className="block type-small tabular-nums text-text-muted">{hideAmounts ? "••••" : formatAmount(t.amount, t.token)}</span>
                </span>
                <span className="type-body tabular-nums text-text">{t.usd === null ? "No price" : money(t.usd)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {holdings && holdings.unknown > 0 && (
        <p className="type-small mt-3 text-text-muted">
          There {holdings.unknown === 1 ? "is" : "are"} also {holdings.unknown} {holdings.unknown === 1 ? "token" : "tokens"} I don&apos;t recognise. Some may be spam that copies real names, so I leave them out.
        </p>
      )}

      {favourite && (
        <>
          <Heading>What you use each one for</Heading>
          <p className="type-body text-text-muted">
            {uses.length === 1 ? `${favourite.token} does all the work.` : `${favourite.token} is your favourite, with ${Math.round((favourite.moved / moved) * 100)}% of the money you moved this past year.`}
          </p>
          <ul className="mt-4 space-y-4">
            {uses.map((u) => (
              <li key={u.token}>
                <p className="flex items-center gap-2.5 type-body text-text">
                  <TokenLogo token={u.token} size={24} />
                  <span className="flex-1 font-semibold">{u.token}</span>
                  <span className="tabular-nums">{money(u.moved)}</span>
                </p>
                <span className="mt-1.5 block h-2 rounded-full bg-surface">
                  <span className="iris-bar block h-2 rounded-full" style={{ width: `${Math.max(2, (u.moved / favourite.moved) * 100)}%`, background: tokenColor(u.token) }} />
                </span>
                <p className="type-small mt-1.5 text-text-muted">
                  {u.times} {u.times === 1 ? "payment" : "payments"}, {u.mostlyTo === null ? "all of it coming in" : `mostly sent to ${u.mostlyTo}`}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      {swaps.length > 0 && (
        <>
          <Heading>Your swap story</Heading>
          <ul className="divide-y divide-border rounded-[20px] bg-surface px-4">
            {swaps.slice(0, 5).map((s) => (
              <li key={`${s.from}-${s.to}`} className="flex min-h-15 items-center gap-3 py-3">
                <span className="flex items-center gap-1.5 text-text-muted">
                  <TokenLogo token={s.from} size={24} />
                  <IconSwap className="h-4 w-4" />
                  <TokenLogo token={s.to} size={24} />
                </span>
                <span className="min-w-0 flex-1 type-body text-text">
                  You turned {s.from} into {s.to} {times(s.times)}.
                </span>
                {s.usd > 0 && <span className="type-small tabular-nums text-text-muted">{money(s.usd)}</span>}
              </li>
            ))}
          </ul>
          <p className="type-small mt-3 text-text-muted">A swap changes the token, not who owns the money, so it never counts as sent or received.</p>
        </>
      )}
      <AskIris
        label={swaps.length > 0 ? "Ask Iris about my swaps" : "Ask Iris about my tokens"}
        question={swaps.length > 0 ? "Which tokens have I swapped the most this year?" : "Which token do I use the most, and what for?"}
        onAsk={onAsk}
      />
    </>
  );
}

export function TokensSection(props: PageProps) {
  return (
    <Page title="Tokens" walletAddress={props.walletAddress} onBack={props.onBack}>
      {(activity) => <Tokens {...props} activity={activity} />}
    </Page>
  );
}
