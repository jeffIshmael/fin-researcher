"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/iris/sheets/bottom-sheet";
import { IconArrowDown, IconArrowUp } from "@/components/iris/icons";
import { AskIris, Chip, Page, type PageProps } from "@/components/iris/sections/page";
import { formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import type { Activity } from "@/lib/iris/use-activity";
import { contactsOf, type Contact } from "@/lib/wallet-data/explore";

const FILTERS: { id: string; label: string; keep: (c: Contact) => boolean }[] = [
  { id: "people", label: "People", keep: (c) => !c.isApp },
  { id: "regular", label: "Regulars", keep: (c) => c.rhythm !== null },
  { id: "new", label: "New", keep: (c) => c.isNew },
  { id: "quiet", label: "Gone quiet", keep: (c) => c.quiet },
  { id: "apps", label: "Apps", keep: (c) => c.isApp },
];
const PAGE = 20;
const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

function People({ activity, labels, hideAmounts, onAsk, onNamePerson, onSeeTransactions }: PageProps & { activity: Activity }) {
  const { ledger, readAt } = activity;
  const contacts = useMemo(() => contactsOf(ledger, readAt), [ledger, readAt]);
  const [filter, setFilter] = useState(FILTERS[0].id);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [open, setOpen] = useState<Contact | null>(null);
  const [shown, setShown] = useState(PAGE);

  const named = (c: Contact) => Boolean(labels[c.address] || c.name);
  const money = (n: number) => formatMoney(n, "USD", hideAmounts);
  const label = (c: Contact) => resolvePersonLabel(c.address, c.name ?? undefined, labels);
  const people = contacts.filter((c) => !c.isApp);
  const known = people.filter(named).length;
  const mystery = people.find((c) => !named(c) && !skipped.includes(c.address));
  const filters = FILTERS.filter((f) => contacts.some(f.keep));
  const list = contacts.filter((filters.find((f) => f.id === filter) ?? filters[0])?.keep ?? (() => true));
  const top = people.filter((c) => c.sent > 0).sort((a, b) => b.sent - a.sent)[0];

  const note = (c: Contact) => {
    if (c.rhythm) return c.rhythm.charAt(0).toUpperCase() + c.rhythm.slice(1);
    if (c.quiet) return `Quiet since ${day(c.lastAt)}`;
    if (c.isNew) return `New since ${day(c.firstAt)}`;
    return `${c.times} ${c.times === 1 ? "payment" : "payments"}`;
  };

  return (
    <>
      <h2 className="type-title text-balance text-text">
        {people.length === 0 ? "Only apps so far, no people." : `You moved money with ${people.length} ${people.length === 1 ? "person" : "people"} this past year.`}
      </h2>
      {top && (
        <p className="type-body mt-2 text-text-muted">
          {named(top) ? label(top) : "One of them"} is your number one, with {money(top.sent)} sent.
        </p>
      )}

      {mystery && (
        <div key={mystery.address} className="iris-block-enter mt-5 rounded-[24px] bg-accent p-5 text-on-accent">
          <p className="type-small font-semibold">
            I know {known} of your {people.length}
          </p>
          <p className="type-title mt-1">Who is this?</p>
          <p className="type-body mt-2">
            {mystery.sent >= mystery.received ? `You sent them ${money(mystery.sent)}` : `They sent you ${money(mystery.received)}`} in the last year. The latest was {money(mystery.lastUsd)}{" "}
            {mystery.lastDirection === "in" ? "to you" : "to them"} on {day(mystery.lastAt)}.
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => onNamePerson(mystery.address)} className="h-12 flex-1 rounded-full bg-bg type-body font-semibold text-text">
              Name them
            </button>
            <button type="button" onClick={() => setSkipped([...skipped, mystery.address])} className="h-12 rounded-full px-5 type-body font-semibold">
              Not sure
            </button>
          </div>
        </div>
      )}

      <div className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {filters.map((f) => (
          <Chip
            key={f.id}
            on={f === (filters.find((x) => x.id === filter) ?? filters[0])}
            onClick={() => {
              setFilter(f.id);
              setShown(PAGE);
            }}
          >
            {f.label}
          </Chip>
        ))}
      </div>

      <ul className="mt-3 divide-y divide-border rounded-[20px] bg-surface px-4 py-1">
        {list.slice(0, shown).map((c) => (
          <li key={c.address}>
            <button type="button" onClick={() => setOpen(c)} className="flex min-h-15 w-full items-center gap-3 py-2.5 text-left">
              <span className="min-w-0 flex-1">
                <span className="block truncate type-body text-text">{label(c)}</span>
                <span className="block type-small text-text-muted">{note(c)}</span>
              </span>
              <span className="shrink-0 text-right type-small tabular-nums">
                {c.sent > 0 && <span className="block text-out">{money(c.sent)} out</span>}
                {c.received > 0 && <span className="block text-in">{money(c.received)} in</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {list.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE)} className="mt-4 h-12 w-full rounded-full bg-surface type-body text-text">
          Show more
        </button>
      )}
      <AskIris label="Ask Iris who I pay regularly" question="Do I pay anyone regularly, and what is coming up next?" onAsk={onAsk} />

      {open && (
        <BottomSheet open onClose={() => setOpen(null)} title={label(open)}>
          <h2 className="type-title truncate text-text">{label(open)}</h2>
          <p className="type-small mt-1 text-text-muted">
            {open.isApp ? "App, " : ""}since {new Date(open.firstAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <p className="rounded-[16px] bg-bg p-3.5 type-small text-text-muted">
              <span className="flex items-center gap-1.5">
                <IconArrowUp className="h-4 w-4 text-out" /> You sent
              </span>
              <span className="mt-1 block type-headline tabular-nums text-text">{money(open.sent)}</span>
            </p>
            <p className="rounded-[16px] bg-bg p-3.5 type-small text-text-muted">
              <span className="flex items-center gap-1.5">
                <IconArrowDown className="h-4 w-4 text-in" /> {open.isApp ? "You got" : "They sent"}
              </span>
              <span className="mt-1 block type-headline tabular-nums text-text">{money(open.received)}</span>
            </p>
          </div>
          <p className="type-body mt-4 text-text-muted">
            {open.times} {open.times === 1 ? "payment" : "payments"}
            {open.rhythm ? `, ${open.rhythm}` : ""}. The latest was {money(open.lastUsd)} on {day(open.lastAt)}.
          </p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => onSeeTransactions(open.address)} className="h-[52px] flex-1 rounded-full border border-border type-small font-semibold text-text">
              See transactions
            </button>
            {!open.isApp && (
              <button
                type="button"
                onClick={() => {
                  setOpen(null);
                  onNamePerson(open.address);
                }}
                className="h-[52px] flex-1 rounded-full bg-accent type-small font-semibold text-on-accent"
              >
                {labels[open.address] ? "Change name" : "Give a name"}
              </button>
            )}
          </div>
        </BottomSheet>
      )}
    </>
  );
}

export function PeopleSection(props: PageProps) {
  return (
    <Page title="People" walletAddress={props.walletAddress} onBack={props.onBack}>
      {(activity) => <People {...props} activity={activity} />}
    </Page>
  );
}
