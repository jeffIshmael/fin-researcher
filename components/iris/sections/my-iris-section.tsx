"use client";

import { useMemo, useRef } from "react";
import { AskIris, Heading, Page, type PageProps } from "@/components/iris/sections/page";
import { WalletEye } from "@/components/iris/wallet-eye";
import { formatMoney } from "@/lib/iris/adapter";
import { shareOrSave } from "@/lib/iris/share-file";
import { renderIrisPng } from "@/lib/iris/share-iris";
import { tokenColor } from "@/lib/iris/tokens";
import type { Activity } from "@/lib/iris/use-activity";
import { changesOf, contactsOf, eyeDaysOf, rhythmOf } from "@/lib/wallet-data/explore";
import { personalityOf } from "@/lib/wallet-data/insights";

const DAYS = 90;
const PARTS = ["Night", "Morning", "Afternoon", "Evening"];
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const WEEK_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function MyIris({ activity, walletAddress, hideAmounts, onAsk, onToast }: PageProps & { activity: Activity }) {
  const { ledger, readAt } = activity;
  const frame = useRef<HTMLDivElement>(null);
  const v = useMemo(() => {
    const recent = ledger.payments.filter((p) => p.at >= readAt - DAYS * 86_400_000);
    const contacts = contactsOf(ledger, readAt);
    return {
      days: eyeDaysOf(ledger, DAYS, readAt),
      grid: rhythmOf(recent),
      changes: changesOf(ledger, contacts, readAt),
      personality: personalityOf(recent, Intl.DateTimeFormat().resolvedOptions().timeZone),
    };
  }, [ledger, readAt]);
  const { days, grid, changes, personality } = v;

  const active = days.filter((d) => d.token).length;
  const tokens = [...new Set(days.flatMap((d) => (d.token ? [d.token] : [])))];
  const name = personality?.name ?? "Just getting started";
  const peak = Math.max(...grid.flat());
  const part = grid.findIndex((row) => row.includes(peak));
  const monthName = new Date(readAt).toLocaleDateString("en-GB", { month: "long" });
  const money = (n: number) => formatMoney(n, "USD", hideAmounts);

  const { sent } = changes;
  const news = [
    sent.now + sent.before > 0 && {
      title: Math.abs(sent.now - sent.before) < 0.01 ? "Sending about the same" : sent.now > sent.before ? "Sending more" : "Sending less",
      body: `${money(sent.now)} so far, against ${money(sent.before)} by this day last month.`,
    },
    changes.newContacts > 0 && {
      title: `${changes.newContacts} new ${changes.newContacts === 1 ? "contact" : "contacts"}`,
      body: `You moved money with them for the first time in ${monthName}.`,
    },
    changes.quiet > 0 && {
      title: `${changes.quiet} went quiet`,
      body: changes.quiet === 1 ? "Someone who used to come up often hasn't lately." : "They used to come up often, and haven't lately.",
    },
  ].filter((x) => x !== false);

  async function share() {
    const eye = frame.current?.querySelector("svg");
    const blob = eye ? await renderIrisPng(eye, name).catch(() => null) : null;
    if (!blob) return onToast("Couldn't make the picture. Try again.");
    const result = await shareOrSave(new File([blob], "my-iris.png", { type: "image/png" }));
    if (result === "saved") onToast("Picture saved");
    if (result === "impossible") onToast("MiniPay can't save pictures. Take a screenshot instead.");
  }

  return (
    <>
      <div ref={frame} className="mx-auto w-full max-w-[280px]">
        <WalletEye address={walletAddress} days={days} className="w-full" />
      </div>
      <h2 className="type-display mt-5 text-balance text-text">{name}</h2>
      <p className="type-body mt-2 text-text-muted">{personality?.why ?? "A few more payments and I'll know your style."}</p>
      <button type="button" onClick={() => void share()} className="mt-5 h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent">
        Share my iris
      </button>
      <p className="type-small mt-3 text-center text-text-muted">The picture never shows amounts or your address.</p>

      <Heading>How to read it</Heading>
      <p className="type-body text-text-muted">
        No two wallets look the same. Each long line is a day you moved money, and you had {active} of them in the last {DAYS} days. The pupil opens wider the more you move.
      </p>
      {tokens.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {tokens.map((t) => (
            <li key={t} className="flex items-center gap-2 type-small text-text">
              <span className="h-3 w-3 rounded-full" style={{ background: tokenColor(t) }} aria-hidden />
              {t}
            </li>
          ))}
        </ul>
      )}

      {news.length > 0 && (
        <>
          <Heading>What changed in {monthName}</Heading>
          <ul className="divide-y divide-border rounded-[20px] bg-surface px-4">
            {news.map((n) => (
              <li key={n.title} className="py-3.5">
                <p className="type-body font-semibold text-text">{n.title}</p>
                <p className="type-small text-text-muted">{n.body}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      {peak > 0 && (
        <>
          <Heading>When your money moves</Heading>
          <div className="rounded-[20px] bg-surface p-4" role="img" aria-label={`Busiest on ${WEEK_LONG[grid[part].indexOf(peak)]}, ${PARTS[part].toLowerCase()}`}>
            {grid.map((row, i) => (
              <div key={PARTS[i]} className="flex items-center">
                <span className="w-20 type-caption text-text-muted">{PARTS[i]}</span>
                {row.map((n, d) => (
                  <span key={d} className="flex h-8 flex-1 items-center justify-center">
                    <span
                      className={`rounded-full ${n ? "bg-accent" : "bg-border"}`}
                      style={{ width: n ? 7 + 17 * Math.sqrt(n / peak) : 4, height: n ? 7 + 17 * Math.sqrt(n / peak) : 4 }}
                    />
                  </span>
                ))}
              </div>
            ))}
            <div className="mt-1 flex">
              <span className="w-20" />
              {WEEK.map((d, i) => (
                <span key={i} className="flex-1 text-center type-caption text-text-muted">
                  {d}
                </span>
              ))}
            </div>
          </div>
          <p className="type-small mt-3 text-text-muted">
            {WEEK_LONG[grid[part].indexOf(peak)]} {PARTS[part].toLowerCase()}s are your busiest time.
          </p>
        </>
      )}
      <AskIris label="Ask Iris to roast me" question="Roast my spending" onAsk={onAsk} />
    </>
  );
}

export function MyIrisSection(props: PageProps) {
  return (
    <Page title="Your Iris" walletAddress={props.walletAddress} onBack={props.onBack}>
      {(activity) => <MyIris {...props} activity={activity} />}
    </Page>
  );
}
