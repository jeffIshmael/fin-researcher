"use client";

import { useState } from "react";
import type { IrisBlock } from "@/lib/iris/types";
import { formatFee, formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import { shortAddress } from "@/lib/iris/alias";
import { isMiniPay } from "@/lib/iris/minipay";
import { TokenLogo } from "@/components/iris/token-logo";
import { IconArrowDown, IconArrowUp, IconChevronDown, IconSwap } from "@/components/iris/icons";

type Item = Extract<IrisBlock, { type: "payments" }>["items"][number];

const amountOf = (p: { amount: number; token: string }) => `${p.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${p.token}`;
const dayOf = (at: string) => {
  const d = new Date(at);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};
const dayAndTime = (at: string) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Transactions Iris found. One opens straight away; in a list, tapping one opens it. */
export function PaymentsCard({
  items,
  wallet,
  own,
  labels,
  hideAmounts,
  startClosed = false,
}: {
  items: Item[];
  wallet: string;
  own: string;
  labels: Record<string, string>;
  hideAmounts: boolean;
  /** In a long list nothing opens by itself. */
  startClosed?: boolean;
}) {
  const thisWallet = !isMiniPay() ? shortAddress(wallet) : wallet.toLowerCase() === own.toLowerCase() ? "Your wallet" : "This wallet";
  const [open, setOpen] = useState<number | null>(items.length === 1 && !startClosed ? 0 : null);
  return (
    <ul className="divide-y divide-border rounded-[20px] bg-surface px-4 py-1">
      {items.map((p, i) => {
        const name = resolvePersonLabel(p.address, p.name ?? undefined, labels);
        const isOpen = open === i;
        const value = hideAmounts ? "••••" : p.usd !== null ? formatMoney(p.usd) : amountOf(p);
        return (
          <li key={p.hash ? `${p.hash}-${i}` : i}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex min-h-15 w-full items-center gap-3 py-2.5 text-left"
            >
              <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg ${p.swap ? "text-accent" : p.direction === "in" ? "text-in" : "text-out"}`}>
                {p.swap ? <IconSwap /> : p.direction === "in" ? <IconArrowDown /> : <IconArrowUp />}
                <TokenLogo token={p.got?.token ?? p.token} size={18} className="absolute -bottom-1 -right-1" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate type-body text-text">{p.got ? `${p.token} to ${p.got.token}` : name}</span>
                <span className="block type-small text-text-muted">
                  {p.swap ? "Swap" : p.direction === "in" ? "Received" : "Sent"}, {dayOf(p.at)}
                </span>
              </span>
              <span className="shrink-0 type-body font-semibold tabular-nums text-text">{value}</span>
              <IconChevronDown className={`-ml-1.5 h-4 w-4 shrink-0 text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
              <div className="iris-block-enter pb-4">
                <dl className="space-y-2 type-small">
                  {[
                    ...(p.got
                      ? [
                          ["Gave", hideAmounts ? "••••" : amountOf(p)],
                          ["Got", hideAmounts ? "••••" : amountOf(p.got)],
                          ["Through", name],
                        ]
                      : [
                          ["Amount", hideAmounts ? "••••" : amountOf(p)],
                          ["From", p.direction === "in" ? name : thisWallet],
                          ["To", p.direction === "in" ? thisWallet : name],
                        ]),
                    ["Time", dayAndTime(p.at)],
                    ["Status", "Completed"],
                    ["Network", "Celo"],
                    ...(typeof p.feeUsd === "number" ? [["Network fee", formatFee(p.feeUsd, hideAmounts)]] : []),
                    ...(p.hash ? [["Hash", `${p.hash.slice(0, 8)}…${p.hash.slice(-6)}`]] : []),
                  ].map(([k, v], row) => (
                    <div key={k} className="iris-line-in flex justify-between gap-4" style={{ animationDelay: `${row * 110}ms` }}>
                      <dt className="text-text-muted">{k}</dt>
                      <dd className="min-w-0 truncate text-right text-text">{v}</dd>
                    </div>
                  ))}
                </dl>
                {p.hash && (
                  <a
                    href={`https://celoscan.io/tx/${p.hash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex h-11 items-center justify-center rounded-full border border-border type-small text-text"
                  >
                    View on block explorer
                  </a>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
