import { formatFee, formatMoney, maskAmountsInText } from "@/lib/iris/adapter";
import type { Finding } from "@/lib/iris/scan";
import { IrisChart } from "@/components/iris/iris-chart";
import { IconDocument, IconRepeat } from "@/components/iris/icons";

const STATEMENT_ROWS = [
  ["Received", "$148.50"],
  ["Sent", "$124.25"],
  ["Network fees", "$0.11"],
];

/** One thing Iris noticed. Used for real results and for the example in onboarding, so they always match. */
export function FindingView({ finding, hideAmounts }: { finding: Finding; hideAmounts: boolean }) {
  const text = maskAmountsInText(finding.text, hideAmounts);
  let chart = null;

  if (finding.kind === "flow") {
    const total = finding.received + finding.sent;
    const net = finding.received - finding.sent;
    chart = hideAmounts ? (
      <IrisChart parts={[]} center="••••" caption="hidden" label="Amounts hidden" />
    ) : (
      <IrisChart
        parts={[
          { share: finding.received / total, color: "var(--in)" },
          { share: finding.sent / total, color: "var(--out)" },
        ]}
        center={formatMoney(net)}
        caption={net >= 0 ? "kept" : "over"}
        label={`${formatMoney(finding.received)} in, ${formatMoney(finding.sent)} out`}
      />
    );
  } else if (finding.kind === "share") {
    chart = (
      <IrisChart parts={[{ share: finding.pct / 100, color: "var(--accent)" }]} center={`${Math.round(finding.pct)}%`} label={text} />
    );
  } else if (finding.kind === "rhythm") {
    chart = (
      <IrisChart
        parts={[{ share: finding.days / finding.outOf, color: "var(--accent)" }]}
        ticks={finding.outOf}
        center={String(finding.days)}
        caption={`of ${finding.outOf} days`}
        label={text}
      />
    );
  }

  if (finding.kind === "fees") {
    chart = (
      <IrisChart
        parts={[{ share: 1, color: "var(--accent)" }]}
        ticks={Math.min(90, Math.max(12, finding.transactions))}
        center={formatFee(finding.usd, hideAmounts)}
        caption={`${finding.transactions} ${finding.transactions === 1 ? "transaction" : "transactions"}`}
        label={text}
      />
    );
  } else if (finding.kind === "recurring") {
    chart = (
      <ul className="w-full space-y-2">
        {finding.rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3 rounded-[16px] bg-surface px-3.5 py-2.5">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[#101010]"
              style={{ background: "var(--tint-recurring)" }}
            >
              <IconRepeat />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block type-body font-semibold text-text">{r.name}</span>
              <span className="block type-small text-text-muted">{r.when}</span>
            </span>
            <span className="type-body font-semibold tabular-nums text-text">{formatMoney(r.usd, "USD", hideAmounts)}</span>
          </li>
        ))}
      </ul>
    );
  } else if (finding.kind === "statement") {
    chart = (
      <div className="w-[176px] rounded-[14px] bg-white p-4 text-[#101010]" role="img" aria-label="An example statement">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px]" style={{ background: "var(--tint-statements)" }}>
          <IconDocument />
        </span>
        <p className="mt-2 type-small font-bold">November 2026</p>
        {STATEMENT_ROWS.map(([k, v]) => (
          <p key={k} className="mt-1.5 flex justify-between border-t border-[#E4E1EC] pt-1.5 type-caption">
            <span className="text-[#64606B]">{k}</span>
            <span className="font-semibold tabular-nums">{v}</span>
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col justify-end">
      {chart && <div className="flex min-h-0 flex-1 items-center">{chart}</div>}
      {finding.kind === "flow" && !hideAmounts && (
        <p className="flex gap-5 pt-3 type-small text-text-muted">
          <span>
            <span className="font-semibold text-in">{formatMoney(finding.received)}</span> in
          </span>
          <span>
            <span className="font-semibold text-out">{formatMoney(finding.sent)}</span> out
          </span>
        </p>
      )}
      <h1 className="iris-finding pt-4 text-text">{text}</h1>
    </div>
  );
}
