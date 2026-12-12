"use client";

import { useEffect, useRef, useState } from "react";
import type { WrappedData } from "@/lib/iris/types";
import { formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import { renderWrappedSharePng } from "@/lib/iris/share-card";
import { IconClose } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { BarChartCard } from "@/components/iris/blocks/message-blocks";

function useCountUp(target: number, active: boolean): number {
  const [val, setVal] = useState(target);
  useEffect(() => {
    if (!active) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 600);
      setVal(target * p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);
  return val;
}

export function WrappedViewer({
  data,
  labels,
  currency,
  globalHideAmounts,
  onNamePerson,
  onClose,
  onToast,
}: {
  data: WrappedData;
  labels: Record<string, string>;
  currency: string;
  globalHideAmounts: boolean;
  onNamePerson: (address: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const fewTransactions = data.txCount < 5;
  const slideIds = fewTransactions ? [1, 2, 8] : [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [shareHideAmounts, setShareHideAmounts] = useState(globalHideAmounts);
  const [shareShowNames, setShareShowNames] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slideNum = slideIds[idx];
  const isLast = idx === slideIds.length - 1;
  const effectiveHide = globalHideAmounts || (slideNum === 9 && shareHideAmounts);

  const animReceived = useCountUp(data.received, slideNum === 2);
  const animSent = useCountUp(data.sent, slideNum === 2);
  const animBiggest = useCountUp(data.biggestDayAmount, slideNum === 5);

  useEffect(() => {
    if (paused || isLast) return;
    const t = setTimeout(() => {
      setIdx((i) => Math.min(slideIds.length - 1, i + 1));
    }, 6000);
    return () => clearTimeout(t);
  }, [idx, paused, isLast, slideIds.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIdx((i) => Math.min(slideIds.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, slideIds.length]);

  function handleTap(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    if (xPct < 0.3) {
      setIdx((i) => Math.max(0, i - 1));
    } else {
      setIdx((i) => Math.min(slideIds.length - 1, i + 1));
    }
  }

  async function handleShare() {
    const blob = await renderWrappedSharePng(data, {
      currency,
      hideAmounts: shareHideAmounts || globalHideAmounts,
      showNames: shareShowNames,
    });
    if (!blob) {
      onToast("Couldn't share. Try again.");
      return;
    }
    const file = new File([blob], "iris-2026-wrapped.png", { type: "image/png" });
    if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "My 2026, understood." });
        return;
      } catch {
        /* fallback to download */
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "iris-2026-wrapped.png";
    a.click();
    URL.revokeObjectURL(url);
    onToast("Saved. Share it from your gallery.");
  }

  const todayStr = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const topNames = data.topPeople
    .slice(0, 3)
    .map((p) => resolvePersonLabel(p.address, p.label, labels));

  return (
    <div
      onClick={handleTap}
      onPointerDown={() => {
        holdTimer.current = setTimeout(() => setPaused(true), 150);
      }}
      onPointerUp={() => {
        if (holdTimer.current) clearTimeout(holdTimer.current);
        setPaused(false);
      }}
      onPointerCancel={() => {
        if (holdTimer.current) clearTimeout(holdTimer.current);
        setPaused(false);
      }}
      className={`fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] flex-col bg-bg px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] text-text ${
        slideNum === 1 || slideNum === 9 ? "iris-wrapped-reveal" : ""
      }`}
    >
      {/* Top progress bars + close */}
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1">
          {slideIds.map((id, i) => (
            <div key={id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-border">
              <div className={`h-full ${i <= idx ? "w-full bg-accent" : "w-0"}`} />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text"
        >
          <IconClose />
        </button>
      </div>

      {/* Slide content */}
      <div key={slideNum} className="iris-block-enter flex flex-1 flex-col justify-center py-6">
        {slideNum === 1 && (
          <div className="flex flex-col items-start">
            <IrisGlyph size={120} state="wake" surface="bg" />
            <h1 className="type-display mt-8 text-text">Your 2026, understood.</h1>
            <p className="type-body mt-2 text-text-muted">Here&apos;s your year in money.</p>
          </div>
        )}

        {slideNum === 2 && (
          <div className="space-y-4">
            <p className="type-headline text-text">You received</p>
            <p className="type-display tabular-nums text-accent" aria-label={effectiveHide ? "amount hidden" : undefined}>
              {formatMoney(animReceived, currency, effectiveHide)}
            </p>
            <p className="type-headline pt-2 text-text">and sent</p>
            <p className="type-display tabular-nums text-text" aria-label={effectiveHide ? "amount hidden" : undefined}>
              {formatMoney(animSent, currency, effectiveHide)}
            </p>
            <p className="type-small pt-2 text-text-muted tabular-nums">
              Net {formatMoney(data.net, currency, effectiveHide, true)} · Through {todayStr}
            </p>
          </div>
        )}

        {slideNum === 3 && (
          <div className="space-y-5">
            <h2 className="type-display text-text">Your busiest month was {data.busiestMonth}.</h2>
            <BarChartCard title="Month by month" bars={data.monthlyBars} />
          </div>
        )}

        {slideNum === 4 && (
          <div className="space-y-5">
            <h2 className="type-display text-text">
              You sent most to {topNames.join(", ")}.
            </h2>
            <div className="space-y-2.5">
              {data.topPeople.slice(0, 3).map((p) => {
                const label = resolvePersonLabel(p.address, p.label, labels);
                const unnamed = label === "New contact";
                return (
                  <div
                    key={p.address}
                    className="flex items-center gap-3 rounded-[20px] border border-border bg-surface p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg type-headline text-accent">
                      {label.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="type-headline truncate text-text">
                        {unnamed ? "A new contact" : label}
                      </p>
                    </div>
                    {unnamed && (
                      <button
                        type="button"
                        onClick={() => onNamePerson(p.address)}
                        className="h-9 rounded-full border border-border bg-bg px-3 type-small text-accent-2"
                      >
                        Name them
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {slideNum === 5 && (
          <div className="space-y-3">
            <h2 className="type-display text-text">Your biggest day was {data.biggestDayDate}.</h2>
            <p className="type-display tabular-nums text-accent" aria-label={effectiveHide ? "amount hidden" : undefined}>
              {formatMoney(animBiggest, currency, effectiveHide)}
            </p>
          </div>
        )}

        {slideNum === 6 && (
          <div className="space-y-5">
            <h2 className="type-display text-text">You were most active on {data.rhythmDay}.</h2>
            <BarChartCard title="By day of week" bars={data.rhythmBars} />
          </div>
        )}

        {slideNum === 7 && (
          <div className="space-y-3">
            <h2 className="type-display text-text">Most of your money lived in {data.topToken}.</h2>
            <p className="type-title tabular-nums text-accent">{data.topTokenPct}% of the year</p>
          </div>
        )}

        {slideNum === 8 && (
          <div className="space-y-4">
            <p className="type-caption text-text-muted">Iris&apos;s take</p>
            <p className="type-title text-text">
              {fewTransactions ? "A quiet start. Come back as your year fills in." : data.irisNote}
            </p>
          </div>
        )}

        {slideNum === 9 && (
          <div className="space-y-5">
            <h2 className="type-display text-text">That&apos;s your 2026!</h2>

            <div className="rounded-[20px] border border-border bg-surface p-4">
              <div className="flex items-center gap-2.5">
                <IrisGlyph size={24} state="static" surface="surface" />
                <span className="type-headline text-accent">My 2026, understood.</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 type-small">
                <div>
                  <p className="type-caption text-text-muted">Received</p>
                  <p className="type-headline tabular-nums text-accent">
                    {formatMoney(data.received, currency, effectiveHide)}
                  </p>
                </div>
                <div>
                  <p className="type-caption text-text-muted">Sent</p>
                  <p className="type-headline tabular-nums text-text">
                    {formatMoney(data.sent, currency, effectiveHide)}
                  </p>
                </div>
              </div>
              <p className="type-small mt-3 text-text-muted">Busiest month: {data.busiestMonth}</p>
              {shareShowNames && data.topPeople[0]?.label && (
                <p className="type-small mt-1 text-text-muted">
                  Top contact: {resolvePersonLabel(data.topPeople[0].address, data.topPeople[0].label, labels)}
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-[20px] border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="type-body text-text">Hide amounts</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={shareHideAmounts}
                  onClick={() => setShareHideAmounts((v) => !v)}
                  className={`h-8 w-14 rounded-full p-1 ${
                    shareHideAmounts ? "bg-accent" : "border border-border bg-bg"
                  }`}
                >
                  <span
                    className={`block h-6 w-6 rounded-full ${
                      shareHideAmounts ? "translate-x-6 bg-on-accent" : "bg-text-muted"
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="type-body text-text">Show names</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={shareShowNames}
                  onClick={() => setShareShowNames((v) => !v)}
                  className={`h-8 w-14 rounded-full p-1 ${
                    shareShowNames ? "bg-accent" : "border border-border bg-bg"
                  }`}
                >
                  <span
                    className={`block h-6 w-6 rounded-full ${
                      shareShowNames ? "translate-x-6 bg-on-accent" : "bg-text-muted"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="h-[52px] w-full rounded-[16px] bg-accent type-body font-semibold text-on-accent"
              >
                Share
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-11 w-full rounded-[16px] border border-border bg-surface type-small text-text"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
