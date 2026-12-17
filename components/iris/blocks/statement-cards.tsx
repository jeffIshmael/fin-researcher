"use client";

import { useState } from "react";
import { periodInWords } from "@/lib/iris/adapter";
import { isMiniPay } from "@/lib/iris/minipay";
import { IconDocument } from "@/components/iris/icons";

const FORMATS = [
  { id: "pdf", label: "PDF", hint: "to read or share" },
  { id: "csv", label: "CSV", hint: "for a spreadsheet" },
] as const;
type Format = (typeof FORMATS)[number]["id"];

/** Makes a statement on request. Nothing is stored; the link makes the file again, and only for a day. */
export function StatementCard({
  walletAddress,
  period,
  format: suggested,
  onToast,
}: {
  walletAddress: string;
  period: string;
  format: Format;
  onToast: (msg: string) => void;
}) {
  const [format, setFormat] = useState<Format>(suggested);
  const [state, setState] = useState<"idle" | "making" | "failed">("idle");
  const [made, setMade] = useState<{ file: File; payments: number; link: string } | null>(null);
  const title = periodInWords(period);

  async function make() {
    setState("making");
    try {
      const res = await fetch("/api/statement", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ walletAddress, period, format, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      if (!res.ok) throw new Error();
      const name = `iris-statement-${period.replace(/[^0-9a-z-]+/gi, "-")}.${format}`;
      setMade({
        file: new File([await res.blob()], name, { type: format === "pdf" ? "application/pdf" : "text/csv" }),
        payments: Number(res.headers.get("x-payments") ?? 0),
        link: new URL(res.headers.get("x-link") ?? "", window.location.origin).href,
      });
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      onToast("Link copied. Open it in your browser.");
    } catch {
      onToast("Couldn't copy the link. Try Download instead.");
    }
  }

  async function share(file: File) {
    try {
      await navigator.share({ files: [file], title: `Statement, ${title}` });
    } catch (e) {
      if (e instanceof Error && e.name !== "AbortError") onToast("Couldn't share. Try Download instead.");
    }
  }

  if (made) {
    // MiniPay ignores files a page makes by itself, so there the file comes from a real link.
    const inMiniPay = isMiniPay();
    const primary = "flex h-12 flex-1 items-center justify-center rounded-full bg-accent type-body font-semibold text-on-accent";
    const secondary = "flex h-12 flex-1 items-center justify-center rounded-full border border-border type-body text-text";
    const canShare = typeof navigator !== "undefined" && Boolean(navigator.canShare?.({ files: [made.file] }));
    return (
      <div className="rounded-[20px] bg-surface p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-[8px] bg-accent text-on-accent">
            <IconDocument />
          </span>
          <div className="min-w-0">
            <p className="type-headline truncate text-text">{title}</p>
            <p className="type-small text-text-muted">
              {made.file.name.endsWith("csv") ? "CSV" : "PDF"}, {made.payments} {made.payments === 1 ? "payment" : "payments"}
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          {!inMiniPay ? (
            <button type="button" onClick={() => download(made.file)} className={primary}>
              Download
            </button>
          ) : (
            !canShare && (
              <a href={made.link} className={primary}>
                Download
              </a>
            )
          )}
          {canShare && (
            <button type="button" onClick={() => void share(made.file)} className={inMiniPay ? primary : secondary}>
              Share
            </button>
          )}
          {inMiniPay && (
            <button type="button" onClick={() => void copyLink(made.link)} className={secondary}>
              Copy link
            </button>
          )}
        </div>
        {inMiniPay && (
          <p className="type-small mt-3 text-text-muted">
            {canShare ? "Or copy the link and open it in your browser." : "If nothing downloads, copy the link and open it in your browser."} It works for one day. Anyone who has it can see
            this statement.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-[20px] bg-surface p-4">
      <p className="type-small text-text-muted">Statement</p>
      <p className="type-title text-text">{title}</p>
      <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Format">
        {FORMATS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={format === f.id}
            disabled={state === "making"}
            onClick={() => setFormat(f.id)}
            className={`rounded-[14px] border px-3.5 py-2.5 text-left ${format === f.id ? "border-accent" : "border-border"}`}
          >
            <span className="block type-body font-semibold text-text">{f.label}</span>
            <span className="block type-caption text-text-muted">{f.hint}</span>
          </button>
        ))}
      </div>
      <p className="type-small mt-3 text-text-muted" role={state === "failed" ? "alert" : undefined}>
        {state === "failed"
          ? "I couldn't make it just now. Try again in a moment."
          : "Every payment, with totals and fees. It includes the wallet address, so share it with care."}
      </p>
      <button
        type="button"
        onClick={() => void make()}
        disabled={state === "making"}
        className="mt-4 h-12 w-full rounded-full bg-accent type-body font-semibold text-on-accent disabled:opacity-60"
      >
        {state === "making" ? "Making it…" : "Make statement"}
      </button>
    </div>
  );
}
