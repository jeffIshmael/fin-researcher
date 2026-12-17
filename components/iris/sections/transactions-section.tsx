"use client";

import { useMemo, useState } from "react";
import { TokenLogo } from "@/components/iris/token-logo";
import { PaymentsCard } from "@/components/iris/blocks/payments-card";
import { IconClose, IconSearch } from "@/components/iris/icons";
import { AskIris, Chip, Page, type PageProps } from "@/components/iris/sections/page";
import { formatFee, formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import type { Activity } from "@/lib/iris/use-activity";
import { entriesOf, monthOf, type Entry } from "@/lib/wallet-data/explore";
import { counted, tiny } from "@/lib/wallet-data/insights";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "in", label: "Received" },
  { id: "out", label: "Sent" },
  { id: "swaps", label: "Swaps" },
  { id: "apps", label: "Apps" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];
const PAGE = 30;

const matchesFilter = ({ payment: p, got }: Entry, f: Filter) =>
  f === "all" || (f === "swaps" ? got !== null || p.swap : f === "apps" ? p.otherIsApp && !p.swap : p.direction === f && !p.swap);

function List({ activity, only, setOnly, labels, hideAmounts, walletAddress, onAsk }: PageProps & { activity: Activity; only: string | null; setOnly: (address: string | null) => void }) {
  const { ledger, readAt } = activity;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [token, setToken] = useState("");
  const [unknown, setUnknown] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const entries = useMemo(() => entriesOf(ledger.payments), [ledger]);
  const known = useMemo(() => entries.filter((e) => (e.payment.usd !== null && !tiny(e.payment)) || e.got), [entries]);
  const hidden = entries.length - known.length;
  const tokens = useMemo(() => [...new Set(known.map((e) => e.payment.token))], [known]);
  const fees = ledger.fees.reduce((s, f) => s + (f.usd ?? 0), 0);

  const words = search.trim().toLowerCase();
  const found = (unknown ? entries : known).filter((e) => {
    const p = e.payment;
    if (only && p.other !== only) return false;
    if (!matchesFilter(e, filter) || (token && p.token !== token && e.got?.token !== token)) return false;
    if (!words) return true;
    const asNumber = Number(words.replace(/[$,]/g, ""));
    if (asNumber > 0 && (Math.abs(p.amount - asNumber) < 0.01 || (p.usd !== null && Math.abs(p.usd - asNumber) < 0.01))) return true;
    return [resolvePersonLabel(p.other, p.otherName ?? undefined, labels), p.other, p.hash, p.token, e.got?.token ?? ""].some((t) => t.toLowerCase().includes(words));
  });

  const feeOf = useMemo(() => new Map(ledger.fees.map((f) => [f.hash, f.usd])), [ledger]);
  const months = new Map<string, Entry[]>();
  for (const e of found.slice(0, shown)) months.set(monthOf(e.payment.at), [...(months.get(monthOf(e.payment.at)) ?? []), e]);
  const monthTotal = (month: string, direction: "in" | "out") =>
    found.filter((e) => monthOf(e.payment.at) === month && e.payment.direction === direction && counted(e.payment)).reduce((s, e) => s + (e.payment.usd ?? 0), 0);
  const reset = () => setShown(PAGE);

  return (
    <>
      <label className="flex h-12 items-center gap-3 rounded-full bg-surface px-4 text-text-muted focus-within:outline focus-within:outline-2 focus-within:outline-accent">
        <IconSearch />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            reset();
          }}
          aria-label="Search transactions"
          placeholder="Name, amount or token"
          className="min-w-0 flex-1 bg-transparent type-body text-text outline-none placeholder:text-text-muted focus-visible:outline-none"
        />
        {search && (
          <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="-mr-3 flex h-11 w-11 items-center justify-center">
            <IconClose className="h-4 w-4" />
          </button>
        )}
      </label>

      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {FILTERS.map((f) => (
          <Chip
            key={f.id}
            on={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              reset();
            }}
          >
            {f.label}
          </Chip>
        ))}
        {tokens.length > 1 && (
          tokens.map((t) => (
            <Chip
              key={t}
              on={token === t}
              onClick={() => {
                setToken(token === t ? "" : t);
                reset();
              }}
            >
              <span className="flex items-center gap-2">
                <TokenLogo token={t} size={20} />
                {t}
              </span>
            </Chip>
          ))
        )}
      </div>

      {only && (
        <button type="button" onClick={() => setOnly(null)} className="mt-3 flex h-11 items-center gap-2 rounded-full bg-accent px-4 type-small font-semibold text-on-accent">
          Only {resolvePersonLabel(only, ledger.payments.find((p) => p.other === only)?.otherName ?? undefined, labels)}
          <IconClose className="h-3.5 w-3.5" />
          <span className="sr-only">Show everyone</span>
        </button>
      )}

      {found.length === 0 && <p className="type-body mt-8 text-text-muted">Nothing matches that. Try another name or amount.</p>}

      {[...months].map(([month, list]) => {
        const [y, m] = month.split("-").map(Number);
        return (
          <section key={month} className="mt-6">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="type-headline text-text">
                {new Date(y, m - 1).toLocaleDateString("en-GB", { month: "long", year: y === new Date(readAt).getFullYear() ? undefined : "numeric" })}
              </h2>
              <p className="flex gap-3 type-small tabular-nums">
                {monthTotal(month, "in") > 0 && <span className="text-in">{formatMoney(monthTotal(month, "in"), "USD", hideAmounts)} in</span>}
                {monthTotal(month, "out") > 0 && <span className="text-out">{formatMoney(monthTotal(month, "out"), "USD", hideAmounts)} out</span>}
              </p>
            </div>
            <PaymentsCard
              startClosed
              items={list.map(({ payment: p, got }) => ({
                direction: p.direction,
                usd: p.usd,
                amount: p.amount,
                token: p.token,
                address: p.other,
                name: p.otherName,
                at: new Date(p.at).toISOString(),
                swap: p.swap,
                got: got ?? undefined,
                hash: p.hash,
                feeUsd: feeOf.get(p.hash) ?? null,
              }))}
              wallet={walletAddress}
              own={walletAddress}
              labels={labels}
              hideAmounts={hideAmounts}
            />
          </section>
        );
      })}

      {found.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE)} className="mt-4 h-12 w-full rounded-full bg-surface type-body text-text">
          Show more
        </button>
      )}

      <div className="mt-8 space-y-3 border-t border-border pt-5 type-small text-text-muted">
        {ledger.fees.length > 0 && (
          <p>
            Network fees over the last year came to <span className="font-semibold text-text">{formatFee(fees, hideAmounts)}</span>, across {ledger.fees.length}{" "}
            {ledger.fees.length === 1 ? "transaction" : "transactions"}.
          </p>
        )}
        {tokens.includes("CELO") && <p>CELO is valued at today&apos;s price, not the price on the day.</p>}
        {hidden > 0 && (
          <p>
            {unknown ? "Showing" : "Hiding"} {hidden} {hidden === 1 ? "transfer" : "transfers"} under a cent or in tokens I don&apos;t recognise. Most are spam or automatic.{" "}
            <button type="button" onClick={() => setUnknown(!unknown)} className="-my-3 py-3 font-semibold text-accent">
              {unknown ? "Hide them" : "Show them"}
            </button>
          </p>
        )}
      </div>
      <AskIris label="Ask Iris to find a payment" question="Find a payment I can't remember" onAsk={onAsk} />
    </>
  );
}

export function TransactionsSection({ person, ...props }: PageProps & { person: string | null }) {
  const [only, setOnly] = useState(person);
  return (
    <Page title="Transactions" walletAddress={props.walletAddress} onBack={props.onBack}>
      {(activity) => <List {...props} activity={activity} only={only} setOnly={setOnly} />}
    </Page>
  );
}
