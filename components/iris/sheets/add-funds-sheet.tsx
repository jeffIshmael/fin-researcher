"use client";

import { useState } from "react";
import { balanceService } from "@/lib/iris/balance";
import { formatMoney } from "@/lib/iris/adapter";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { BottomSheet } from "@/components/iris/sheets/bottom-sheet";

const PRESETS = [1, 3, 5];

export function AddFundsSheet({
  open,
  currency,
  hideAmounts,
  onClose,
  onSuccess,
}: {
  open: boolean;
  currency: string;
  hideAmounts: boolean;
  onClose: () => void;
  onSuccess: (newBalance: number) => void;
}) {
  const [selected, setSelected] = useState<number | "other">(3);
  const [custom, setCustom] = useState("10");
  const [status, setStatus] = useState<"idle" | "confirming" | "success" | "error">("idle");
  const [newBalance, setNewBalance] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const amount = selected === "other" ? Math.max(0.5, Number(custom) || 0) : selected;

  async function handleAdd() {
    if (amount <= 0) return;
    setStatus("confirming");
    setErrorMsg("");
    try {
      const res = await balanceService.startTopUp(amount);
      if (res.status === "succeeded") {
        setNewBalance(res.newBalanceUsd);
        setStatus("success");
        onSuccess(res.newBalanceUsd);
      } else {
        setStatus("error");
        setErrorMsg(res.error ?? "Top-up did not complete. Please try again.");
      }
    } catch {
      setStatus("error");
      setErrorMsg("Could not confirm the transaction. Please try again.");
    }
  }

  function resetAndClose() {
    setStatus("idle");
    setErrorMsg("");
    onClose();
  }

  return (
    <BottomSheet open={open} onClose={resetAndClose} title="Add funds">
      <h2 className="type-headline">Add funds</h2>

      {status === "confirming" && (
        <div className="flex flex-col items-center py-8">
          <IrisGlyph size={40} state="thinking" surface="surface" ariaLabel="Iris is confirming" />
          <p className="type-small mt-4 text-text-muted">Confirming in your wallet…</p>
        </div>
      )}

      {status === "success" && (
        <div className="py-6">
          <p className="type-title text-accent tabular-nums">Added {formatMoney(amount, currency, hideAmounts)}</p>
          {newBalance !== null && (
            <p className="type-small mt-1 text-text-muted tabular-nums">
              New balance: {formatMoney(newBalance, currency, hideAmounts)}
            </p>
          )}
          <button
            onClick={resetAndClose}
            className="mt-6 h-[52px] w-full rounded-[16px] bg-accent type-body font-semibold text-on-accent"
          >
            Done
          </button>
        </div>
      )}

      {(status === "idle" || status === "error") && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelected(val)}
                className={`h-11 rounded-full border px-4 type-small tabular-nums ${
                  selected === val ? "border-accent bg-bg text-accent" : "border-border text-text"
                }`}
              >
                {formatMoney(val, currency, hideAmounts)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelected("other")}
              className={`h-11 rounded-full border px-4 type-small ${
                selected === "other" ? "border-accent bg-bg text-accent" : "border-border text-text"
              }`}
            >
              Other
            </button>
          </div>

          {selected === "other" && (
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              aria-label="Custom amount"
              className="type-body mt-3 h-12 w-full rounded-[12px] border border-border bg-bg px-3.5 text-text tabular-nums outline-none focus:border-accent"
            />
          )}

          <p className="type-caption mt-3 text-text-muted">
            This balance is only for using Iris. It can&apos;t be withdrawn or sent.
          </p>
          <p className="type-small mt-3 text-text">
            You&apos;ll confirm one transaction in your wallet. Asking questions never needs another confirmation.
          </p>

          {status === "error" && <p className="type-small mt-3 text-danger">{errorMsg}</p>}

          <button
            onClick={handleAdd}
            disabled={amount <= 0}
            className="mt-5 h-[52px] w-full rounded-[16px] bg-accent type-body font-semibold text-on-accent disabled:opacity-40"
          >
            {status === "error" ? "Try again" : `Add ${formatMoney(amount, currency, hideAmounts)}`}
          </button>
        </>
      )}
    </BottomSheet>
  );
}

