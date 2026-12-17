"use client";

import { useEffect, useState } from "react";
import { confirmTopUp, type AiBalance } from "@/lib/iris/balance";
import { fetchCeloTokenBalance, type TopUpCurrency } from "@/lib/iris/celo-tokens";
import { formatMoney } from "@/lib/iris/adapter";
import { pay, PaymentProblem, type PaymentOrder, type WalletProvider } from "@/lib/iris/pay";
import { MINIPAY_ADD_CASH_URL } from "@/lib/iris/minipay";
import { Confetti } from "@/components/iris/confetti";
import { IconCheck, IconClose } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { TokenLogo } from "@/components/iris/token-logo";
import { TokenPicker } from "@/components/iris/token-picker";

// The only three MiniPay allows. USDT is required, so it comes first.
const CURRENCIES: TopUpCurrency[] = ["USDT", "USDC", "USDm"];
/** MiniPay takes the network fee from the same token. */
const MINIPAY_FEE_USD = 0.01;
const PRESETS = ["1", "2", "5"];

export function AddFundsSheet({
  open,
  walletAddress,
  inMiniPay,
  getProvider,
  balance,
  currency,
  hideAmounts,
  onClose,
  onSuccess,
}: {
  open: boolean;
  walletAddress: string;
  inMiniPay: boolean;
  getProvider: () => Promise<WalletProvider | null>;
  balance: AiBalance | null;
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
  const [status, setStatus] = useState<"idle" | "approving" | "confirming" | "success" | "waiting" | "error">("idle");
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

  const topUp = balance?.topUp ?? null;
  const smallest = topUp?.smallestUsd ?? 0;
  // Payments are in whole cents.
  const parsedAmount = Math.round(Number(amountInput) * 100) / 100;
  const hasValidAmount = amountInput.trim().length > 0 && Number.isFinite(parsedAmount) && parsedAmount > 0;
  const insufficientBalance =
    hasValidAmount && walletBalance !== null && parsedAmount + (inMiniPay ? MINIPAY_FEE_USD : 0) > walletBalance;
  const busy = status === "approving" || status === "confirming";
  const canBuy =
    topUp !== null &&
    hasValidAmount &&
    parsedAmount >= smallest &&
    !checkingBalance &&
    walletBalance !== null &&
    !insufficientBalance &&
    !busy;

  async function handleBuy() {
    if (!canBuy || !topUp) return;
    setStatus("approving");
    setErrorMsg("");
    let order: PaymentOrder;
    try {
      const provider = await getProvider();
      if (!provider) throw new PaymentProblem("I couldn't reach your wallet. Close this, sign in again, and retry.");
      order = await pay({ provider, from: walletAddress, to: topUp.to, currency: selectedCurrency, usd: parsedAmount, inMiniPay, canSign: topUp.signed, mark: topUp.mark });
    } catch (e) {
      setStatus("error");
      setErrorMsg(e instanceof PaymentProblem ? e.message : "Your wallet couldn't send that payment. Nothing was taken. Please try again.");
      return;
    }
    // From here the money may have moved, so nothing may read as a failure unless the server is sure.
    setStatus("confirming");
    const result = await confirmTopUp(walletAddress, order);
    if (result.status === "added") {
      setNewBalance(result.balanceUsd);
      setStatus("success");
      onSuccess(result.balanceUsd);
    } else if (result.status === "refused") {
      setStatus("error");
      setErrorMsg(result.reason);
    } else setStatus("waiting");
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
          <h2 className="type-headline text-text">{status === "success" ? "" : "Add funds"}</h2>
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full text-text-muted hover:text-text disabled:opacity-40"
          >
            <IconClose />
          </button>
        </div>

        {busy && (
          <div className="flex flex-col items-center py-8">
            <IrisGlyph size={40} state="thinking" ariaLabel="Iris is confirming" />
            <p className="type-small mt-4 text-text-muted">{status === "approving" ? "Approve the payment in your wallet." : "Waiting for Celo to confirm. Usually a few seconds."}</p>
          </div>
        )}

        {status === "success" && (
          <div className="pb-1 pt-4 text-center" role="status">
            <div className="relative mx-auto h-24 w-24">
              <Confetti />
              <IrisGlyph size={96} state="happy" />
              <span className="iris-stamp absolute -right-1 bottom-0 flex h-9 w-9 items-center justify-center rounded-full border-4 border-surface bg-in text-[#101010]">
                <IconCheck className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-5 type-display tabular-nums text-text">{formatMoney(parsedAmount, currency, hideAmounts)} added</p>
            {newBalance !== null && (
              <p className="mt-2 type-body text-text-muted">
                Your AI balance is now <span className="font-semibold tabular-nums text-text">{formatMoney(newBalance, currency, hideAmounts)}</span>.
              </p>
            )}
            <p className="mt-4 inline-flex items-center gap-2 type-small tabular-nums text-text-muted">
              <TokenLogo token={selectedCurrency} size={20} />
              Paid with {hideAmounts ? "••••" : parsedAmount.toFixed(2)} {selectedCurrency}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent"
            >
              Start asking
            </button>
          </div>
        )}

        {status === "waiting" && (
          <div className="py-6">
            <p className="type-title text-text">Your payment is on its way.</p>
            <p className="type-small mt-1 text-text-muted">It&apos;s taking longer than usual. It will be added by itself, so please don&apos;t pay again.</p>
            <button type="button" onClick={handleClose} className="mt-6 h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent">
              Okay
            </button>
          </div>
        )}

        {(status === "idle" || status === "error") && (
          <div className="mt-4 space-y-4">
            {topUp ? (
              <p className="type-body text-text-muted">
                You have{" "}
                <span className="font-semibold tabular-nums text-text">{formatMoney(balance?.usd ?? 0, currency, hideAmounts)}</span> left
                for asking.
              </p>
            ) : (
              <p className="type-body text-text-muted">
                {balance ? "Adding funds isn't open yet. Questions are free for now." : "I can't reach your AI balance right now. Try again in a moment."}
              </p>
            )}

            {balance?.locked && (
              <div className="rounded-[16px] border border-border bg-bg p-3.5">
                <p className="type-small text-text">There&apos;s more money on this wallet, added on another phone or browser.</p>
                <p className="type-small mt-1 text-text-muted">Add {formatMoney(smallest)} or more from here to show the wallet is yours. It all goes into your balance.</p>
                <button type="button" onClick={() => setAmountInput(String(smallest))} className="mt-2 h-11 type-small font-semibold text-accent">
                  Add just {formatMoney(smallest)}
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Amount">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={amountInput === p}
                  onClick={() => setAmountInput(p)}
                  className={`relative h-16 rounded-[16px] border type-title tabular-nums text-text ${
                    amountInput === p ? "border-accent bg-bg" : "border-border"
                  }`}
                >
                  ${p}
                  {amountInput === p && (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-on-accent">
                      <IconCheck className="h-3.5 w-3.5" />
                    </span>
                  )}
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
                <TokenPicker tokens={CURRENCIES} value={selectedCurrency} label="Pay with" onChange={setSelectedCurrency} />
              </div>

              <div className="mt-2 space-y-0.5 type-small text-text-muted">
                {/* Always there, so nobody has to guess. It turns red when the amount is under it. */}
                {smallest > 0 && (
                  <p className={hasValidAmount && parsedAmount < smallest ? "text-danger" : ""}>The minimum is {formatMoney(smallest)}.</p>
                )}
                <p>
                  {checkingBalance
                    ? `Checking ${selectedCurrency} balance…`
                    : walletBalance !== null
                      ? `You have ${hideAmounts ? "••••" : walletBalance.toFixed(2)} ${selectedCurrency} in your wallet`
                      : `Could not read ${selectedCurrency} balance`}
                </p>
              </div>

              {insufficientBalance && (
                <p className="type-small mt-2 text-danger">
                  {inMiniPay && walletBalance !== null && parsedAmount <= walletBalance
                    ? "Leave about 1¢ for the network fee."
                    : `That's more ${selectedCurrency} than you have.`}{" "}
                  {inMiniPay && (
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
