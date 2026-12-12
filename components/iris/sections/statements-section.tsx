"use client";

import { useState } from "react";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { MessageBlockView } from "@/components/iris/blocks/message-blocks";
import { SectionHeader } from "@/components/iris/sections/section-header";

const PERIODS = ["30 days", "90 days", "1 year"] as const;
const FORMATS = ["pdf", "csv"] as const;

export function StatementsSection({
  currency,
  hideAmounts,
  labels,
  onBack,
  onToast,
}: {
  currency: string;
  hideAmounts: boolean;
  labels: Record<string, string>;
  onBack: () => void;
  onToast: (msg: string) => void;
}) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("30 days");
  const [format, setFormat] = useState<(typeof FORMATS)[number]>("pdf");
  const [generating, setGenerating] = useState(false);
  const [statements, setStatements] = useState<{ period: string; format: "pdf" | "csv"; url: string }[]>([
    { period: "Last 30 days", format: "pdf", url: "#statement-sample" },
  ]);

  async function handleGenerate() {
    setGenerating(true);
    await new Promise((r) => setTimeout(r, 900));
    setStatements((prev) => [{ period, format, url: `#statement-${Date.now()}` }, ...prev]);
    setGenerating(false);
  }

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Statements" onBack={onBack} />
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="space-y-3 rounded-[20px] border border-border bg-surface p-4">
          <div>
            <p className="type-small text-text-muted">Period</p>
            <div className="mt-2 flex gap-2">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`h-9 rounded-full border px-3.5 type-small ${
                    period === p ? "border-accent bg-bg text-accent" : "border-border text-text"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="type-small text-text-muted">Format</p>
            <div className="mt-2 flex gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`h-9 rounded-full border px-4 type-small uppercase ${
                    format === f ? "border-accent bg-bg text-accent" : "border-border text-text"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="mt-2 h-[52px] w-full rounded-[16px] bg-accent type-body font-semibold text-on-accent disabled:opacity-40"
          >
            Generate
          </button>
        </div>

        {generating && (
          <div className="flex items-center gap-3 py-2">
            <IrisGlyph size={28} state="thinking" surface="bg" ariaLabel="Iris is thinking" />
            <p className="type-small text-text-muted">Putting your statement together…</p>
          </div>
        )}

        <div className="space-y-3">
          <p className="type-small text-text-muted">Earlier statements</p>
          {statements.map((s, idx) => (
            <MessageBlockView
              key={`${s.period}-${idx}`}
              block={{ type: "statement", period: s.period, format: s.format, url: s.url }}
              cb={{
                currency,
                hideAmounts,
                labels,
                onExplainTx: () => {},
                onNamePerson: () => {},
                onOpenSafety: () => {},
                onAddFunds: () => {},
                onOpenWrapped: () => {},
                onToast,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

