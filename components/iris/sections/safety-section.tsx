"use client";

import { useState } from "react";
import type { AppPermission } from "@/lib/iris/types";
import { BottomSheet } from "@/components/iris/sheets/bottom-sheet";
import { SectionHeader } from "@/components/iris/sections/section-header";

// TODO(backend): Replace mock permissions & address check with live safety endpoints.
export function SafetySection({
  permissions,
  onBack,
  onToast,
}: {
  permissions: AppPermission[];
  onBack: () => void;
  onToast: (msg: string) => void;
}) {
  const [items, setItems] = useState(permissions);
  const [reviewing, setReviewing] = useState<AppPermission | null>(null);
  const [checkInput, setCheckInput] = useState("");
  const [checkResult, setCheckResult] = useState<string | null>(null);

  const highRiskCount = items.filter((i) => i.risk === "high").length;

  function handleCheckAddress(e: React.FormEvent) {
    e.preventDefault();
    const val = checkInput.trim();
    if (!val) return;
    if (/^0x0+$/i.test(val) || val.length < 10) {
      setCheckResult("New wallet, no activity yet.");
    } else {
      setCheckResult("Active for over a year.");
    }
  }

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Safety" onBack={onBack} />
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div
          className={`rounded-[20px] border bg-surface p-4 ${
            highRiskCount > 0 ? "border-danger" : "border-border"
          }`}
        >
          <p className="type-headline text-text">
            {highRiskCount > 0 ? `${highRiskCount} thing to review` : "Nothing needs your attention"}
          </p>
          <p className="type-small mt-1 text-text-muted">
            {highRiskCount > 0
              ? "One app can spend any amount of your tokens."
              : "Your token permissions look normal."}
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="type-small text-text-muted">App permissions</p>
          {items.length === 0 ? (
            <div className="rounded-[20px] border border-border bg-surface p-4">
              <p className="type-body text-text-muted">No apps have permission to spend your tokens.</p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-[20px] border bg-surface p-4 ${
                  item.risk === "high" ? "border-danger" : "border-border"
                }`}
              >
                <div className="min-w-0">
                  <p className="type-body font-semibold text-text">{item.appName}</p>
                  <p className="type-small text-text-muted">
                    {item.scope}, {item.token}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewing(item)}
                  className="h-11 shrink-0 rounded-full border border-border bg-bg px-4 type-small text-text"
                >
                  Review
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleCheckAddress} className="space-y-2.5">
          <p className="type-small text-text-muted">Check an address</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={checkInput}
              onChange={(e) => setCheckInput(e.target.value)}
              placeholder="Paste a wallet address"
              className="h-12 min-w-0 flex-1 rounded-[12px] border border-border bg-surface px-3.5 type-body text-text placeholder:text-text-muted outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="h-12 shrink-0 rounded-[16px] bg-accent px-4 type-small font-semibold text-on-accent"
            >
              Check
            </button>
          </div>
          {checkResult && (
            <div className="rounded-[12px] border border-border bg-surface px-3.5 py-3 type-small text-text">
              {checkResult}
            </div>
          )}
        </form>
      </div>

      <BottomSheet open={Boolean(reviewing)} onClose={() => setReviewing(null)} title="Review permission">
        {reviewing && (
          <>
            <h2 className="type-headline">{reviewing.appName}</h2>
            <p className="type-body mt-2 text-text-muted">{reviewing.explanation}</p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setItems((prev) => prev.filter((x) => x.id !== reviewing.id));
                  setReviewing(null);
                  onToast("Confirm in your wallet to remove access.");
                }}
                className="h-[52px] w-full rounded-[16px] bg-danger type-body font-semibold text-on-accent"
              >
                Remove access
              </button>
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="h-11 w-full rounded-[16px] border border-border bg-bg type-small text-text"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </BottomSheet>
    </div>
  );
}

