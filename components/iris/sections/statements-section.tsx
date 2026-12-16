"use client";

import { useState } from "react";
import { StatementCard } from "@/components/iris/blocks/statement-cards";
import { Chip } from "@/components/iris/sections/page";
import { SectionHeader } from "@/components/iris/sections/section-header";

const pad = (n: number) => String(n).padStart(2, "0");
const month = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const day = (d: Date) => `${month(d)}-${pad(d.getDate())}`;

function periodsAt(now: Date) {
  return [
    { label: "This month", period: month(now) },
    { label: "Last month", period: month(new Date(now.getFullYear(), now.getMonth() - 1, 1)) },
    { label: "Last 90 days", period: "90d" },
    { label: String(now.getFullYear()), period: String(now.getFullYear()) },
  ];
}

/** Pick the dates, pick the format, download. No language model, so it costs no AI balance. */
export function StatementsSection({ walletAddress, onToast, onBack }: { walletAddress: string; onToast: (msg: string) => void; onBack: () => void }) {
  const [now] = useState(() => new Date());
  const periods = periodsAt(now);
  const [picked, setPicked] = useState<string | null>(periods[0].period);
  const [from, setFrom] = useState(() => day(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
  const [to, setTo] = useState(() => day(now));
  const valid = from !== "" && to !== "" && from <= to;
  const period = picked ?? (valid ? `${from}/${to}` : null);
  const input = "mt-1.5 h-12 w-full min-w-0 rounded-[14px] bg-surface px-3 type-body text-text";

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Statements" onBack={onBack} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-4">
        <h2 className="type-title text-balance text-text">Which dates do you need?</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {periods.map((p) => (
            <Chip key={p.period} on={picked === p.period} onClick={() => setPicked(p.period)}>
              {p.label}
            </Chip>
          ))}
          <Chip on={picked === null} onClick={() => setPicked(null)}>
            Choose dates
          </Chip>
        </div>

        {picked === null && (
          <div className="iris-block-enter mt-4 grid grid-cols-2 gap-3">
            <label className="min-w-0 type-small text-text-muted">
              From
              <input type="date" value={from} max={to || day(now)} onChange={(e) => setFrom(e.target.value)} className={input} />
            </label>
            <label className="min-w-0 type-small text-text-muted">
              To
              <input type="date" value={to} min={from} max={day(now)} onChange={(e) => setTo(e.target.value)} className={input} />
            </label>
          </div>
        )}

        <div className="mt-6">
          {period ? (
            <StatementCard key={period} walletAddress={walletAddress} period={period} format="pdf" onToast={onToast} />
          ) : (
            <p className="type-body text-text-muted">Choose a start date that comes before the end date.</p>
          )}
        </div>
        <p className="type-small mt-4 text-text-muted">Statements are free. They&apos;re made for you on the spot, and no copy is kept.</p>
      </div>
    </div>
  );
}
