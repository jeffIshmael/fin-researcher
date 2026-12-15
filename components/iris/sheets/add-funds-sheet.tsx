"use client";

import { useEffect, useState } from "react";
import { balanceService } from "@/lib/iris/balance";
import { fetchCeloTokenBalance, type TopUpCurrency } from "@/lib/iris/celo-tokens";
import { formatMoney } from "@/lib/iris/adapter";
import { MINIPAY_ADD_CASH_URL, isMiniPay } from "@/lib/iris/minipay";
import { IconClose } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";

// The only three MiniPay allows. USDT is required, so it comes first.
const CURRENCIES: TopUpCurrency[] = ["USDT", "USDC", "USDm"];
const PRESETS = ["1", "2", "5"];

export function AddFundsSheet({
  open,
  walletAddress,
  currentBalanceUsd,
  currency,
  hideAmounts,
  onClose,
  onSuccess,
}: {
  open: boolean;
  walletAddress: string;
  currentBalanceUsd: number;
  currency: string;
  hideAmounts: boolean;
  onClose: () => void;
  onSuccess: (newBalance: number) => void;
}) {
  const [amountInput, setAmountInput] = useState("");
  const [selectedCurrency, setSelectedCurrency] = useState<TopUpCurrency>("USDT");
  const [balanceResult, setBalanceResult] = useState<{
    key: string;
    balance: number | null;
  } | null>(null);
  const [status, setStatus] = useState<"idle" | "confirming" | "success" | "error">("idle");
  const [newBalance, setNewBalance] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const balanceKey = `${walletAddress}:${selectedCurrency}`;

  useEffect(() => {
    if (!open || !walletAddress) return;
    let cancelled = false;
    fetchCeloTokenBalance(walletAddress, selectedCurrency).then((bal) => {
      if (cancelled) return;
      setBalanceResult({ key: `${walletAddress}:${selectedCurrency}`, balance: bal });
    });
    return () => {
      cancelled = true;
    };
  }, [open, walletAddress, selectedCurrency]);

  if (!open) return null;

  const checkingBalance = Boolean(walletAddress) && balanceResult?.key !== balanceKey;
  const walletBalance = balanceResult?.key === balanceKey ? balanceResult.balance : null;

  const parsedAmount = Number(amountInput);
  const hasValidAmount = amountInput.trim().length > 0 && Number.isFinite(parsedAmount) && parsedAmount > 0;
  const insufficientBalance =
    hasValidAmount && walletBalance !== null && parsedAmount > walletBalance;
  const canBuy =
    Boolean(walletAddress) &&
    hasValidAmount &&
    !checkingBalance &&
    walletBalance !== null &&
    !insufficientBalance &&
    status !== "confirming";

  async function handleBuy() {
    if (!canBuy) return;
    setStatus("confirming");
    setErrorMsg("");
    try {
      // TODO(backend): Execute on-chain ERC-20 transfer via Privy wallet before crediting AI balance.
      const res = await balanceService.startTopUp(walletAddress, parsedAmount);
      if (res.status === "succeeded") {
        setNewBalance(res.newBalanceUsd);
        setStatus("success");
        onSuccess(res.newBalanceUsd);
      } else {
        setStatus("error");
        setErrorMsg(res.error ?? "Transaction did not complete. Please try again.");
      }
    } catch {
      setStatus("error");
      setErrorMsg("Could not confirm the transaction. Please try again.");
    }
  }

  function handleClose() {
    setStatus("idle");
    setErrorMsg("");
    setAmountInput("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Add funds"
    >
      {/* Backdrop does NOT close the modal: user must press X at top right */}
      <div className="absolute inset-0 bg-bg/60" aria-hidden />

      <div className="iris-sheet-in relative z-10 w-full max-w-[430px] rounded-t-[28px] border-t border-border bg-surface px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-5 text-text">
        <div className="flex items-center justify-between">
          <h2 className="type-headline text-text">Add funds</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full text-text-muted hover:text-text"
          >
            <IconClose />
          </button>
        </div>

        {status === "confirming" && (
          <div className="flex flex-col items-center py-8">
            <IrisGlyph size={40} state="thinking" ariaLabel="Iris is confirming" />
            <p className="type-small mt-4 text-text-muted">Confirming transaction in your wallet…</p>
          </div>
        )}

        {status === "success" && (
          <div className="py-6">
            <p className="type-title text-in tabular-nums">
              Added {formatMoney(parsedAmount, currency, hideAmounts)}
            </p>
            {newBalance !== null && (
              <p className="type-small mt-1 text-text-muted tabular-nums">
                AI balance: {formatMoney(newBalance, currency, hideAmounts)}
              </p>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent"
            >
              Done
            </button>
          </div>
        )}

        {(status === "idle" || status === "error") && (
          <div className="mt-4 space-y-4">
            <p className="type-body text-text-muted">
              You have{" "}
              <span className="font-semibold tabular-nums text-text">{formatMoney(currentBalanceUsd, currency, hideAmounts)}</span> left
              for asking.
            </p>

            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Amount">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={amountInput === p}
                  onClick={() => setAmountInput(p)}
                  className={`h-16 rounded-[16px] border type-title tabular-nums text-text ${
                    amountInput === p ? "border-accent" : "border-border"
                  }`}
                >
                  ${p}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <input
                  id="add-funds-amount"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  aria-label="Other amount"
                  value={PRESETS.includes(amountInput) ? "" : amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Other amount"
                  className="h-12 min-w-0 flex-1 rounded-[14px] border border-border bg-bg px-3.5 type-body tabular-nums text-text placeholder:text-text-muted outline-none focus:border-accent"
                />
                <select
                  aria-label="Pay with"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value as TopUpCurrency)}
                  className="h-12 shrink-0 rounded-[14px] border border-border bg-bg px-3 type-small font-semibold text-text outline-none focus:border-accent"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2 flex items-center justify-between type-caption">
                <span className="text-text-muted">
                  {checkingBalance
                    ? `Checking ${selectedCurrency} balance…`
                    : walletBalance !== null
                      ? `You have ${hideAmounts ? "••••" : walletBalance.toFixed(2)} ${selectedCurrency} in your wallet`
                      : `Could not read ${selectedCurrency} balance`}
                </span>
              </div>

              {insufficientBalance && (
                <p className="type-small mt-2 text-danger">
                  That&apos;s more {selectedCurrency} than you have.{" "}
                  {isMiniPay() && (
                    <a href={MINIPAY_ADD_CASH_URL} className="font-semibold text-accent">
                      Deposit in MiniPay
                    </a>
                  )}
                </p>
              )}
            </div>

            {status === "error" && <p className="type-small text-danger">{errorMsg}</p>}

            <button
              type="button"
              onClick={handleBuy}
              disabled={!canBuy}
              className="h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent disabled:opacity-40"
            >
              {status === "error" ? "Try again" : hasValidAmount ? `Add ${formatMoney(parsedAmount)}` : "Add funds"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
