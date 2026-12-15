"use client";

import { useState } from "react";
import type { PersonItem } from "@/lib/iris/types";
import { formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import { SectionHeader } from "@/components/iris/sections/section-header";

export function PeopleSection({
  people,
  labels,
  currency,
  hideAmounts,
  onNamePerson,
  onBack,
}: {
  people: PersonItem[];
  labels: Record<string, string>;
  currency: string;
  hideAmounts: boolean;
  onNamePerson: (address: string) => void;
  onBack: () => void;
}) {
  const [sortBy, setSortBy] = useState<"volume" | "count">("volume");

  const sorted = [...people].sort((a, b) =>
    sortBy === "volume" ? b.volume - a.volume : (b.count ?? 0) - (a.count ?? 0),
  );

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="People" onBack={onBack} />
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSortBy("volume")}
            className={`h-9 rounded-full border px-3.5 type-small ${
              sortBy === "volume" ? "border-accent bg-surface text-accent" : "border-border text-text"
            }`}
          >
            Most money
          </button>
          <button
            type="button"
            onClick={() => setSortBy("count")}
            className={`h-9 rounded-full border px-3.5 type-small ${
              sortBy === "count" ? "border-accent bg-surface text-accent" : "border-border text-text"
            }`}
          >
            Most often
          </button>
        </div>

        {sorted.length === 0 ? (
          <div className="rounded-[20px] border border-border bg-surface p-4">
            <p className="type-body text-text-muted">
              Nothing to show yet. Once you send or receive money, I&apos;ll start explaining it.
            </p>
          </div>
        ) : (
          <div className="rounded-[20px] border border-border bg-surface p-4">
            <ul className="divide-y divide-border">
              {sorted.map((p) => {
                const label = resolvePersonLabel(p.address, p.label, labels);
                const isUnnamed = !labels[p.address.toLowerCase()] && !p.label;
                const initial = label.charAt(0).toUpperCase();
                return (
                  <li
                    key={p.address}
                    role="button"
                    tabIndex={0}
                    onClick={() => onNamePerson(p.address)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onNamePerson(p.address);
                      }
                    }}
                    className="flex min-h-[56px] cursor-pointer items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg type-small font-semibold text-accent">
                      {initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="type-body truncate text-text">{label}</p>
                      <p className="type-caption text-text-muted">
                        {p.isService ? "Service" : p.count ? `${p.count} transfers` : "Contact"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {isUnnamed && <span className="type-small text-accent-2">Name</span>}
                      <span className="type-body tabular-nums text-text" aria-label={hideAmounts ? "amount hidden" : undefined}>
                        {formatMoney(p.volume, currency, hideAmounts)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

