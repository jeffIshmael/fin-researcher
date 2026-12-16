import { formatFee, formatMoney, maskAmountsInText } from "@/lib/iris/adapter";
import type { Finding } from "@/lib/iris/scan";
import { IrisChart } from "@/components/iris/iris-chart";

/** One thing Iris noticed. */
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
        caption={net >= 0 ? "more in" : "more out"}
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
