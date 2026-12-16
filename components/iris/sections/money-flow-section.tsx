"use client";

import { useEffect, useMemo, useState } from "react";
import { IconClose, IconPlay } from "@/components/iris/icons";
import { AskIris, Page, type PageProps } from "@/components/iris/sections/page";
import { formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import type { Activity } from "@/lib/iris/use-activity";
import { flowOf, recentMonths, type Stream } from "@/lib/wallet-data/explore";

const MONTHS = 6;
const PLAY_MS = 1900;
const CX = 180;
const CY = 226;
const R = 62;
const r1 = (n: number) => Math.round(n * 10) / 10;

const FIBRES = Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2;
  const outer = R - 2 - (i % 3) * 2.5;
  return { x1: r1(CX + Math.cos(a) * 48), y1: r1(CY + Math.sin(a) * 48), x2: r1(CX + Math.cos(a) * outer), y2: r1(CY + Math.sin(a) * outer) };
});

const monthName = (key: string, style: "long" | "short" = "long") => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1).toLocaleDateString("en-GB", { month: style });
};
const clip = (s: string) => (s.length > 12 ? `${s.slice(0, 11)}…` : s);

function labelOf(s: Stream, labels: Record<string, string>) {
  return s.address ? resolvePersonLabel(s.address, s.name ?? undefined, labels) : `${s.members} others`;
}

function NodeIcon({ s, x, y }: { s: Stream; x: number; y: number }) {
  const line = { fill: "none", stroke: "#101010", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g transform={`translate(${x - 10} ${y - 10}) scale(0.833)`} {...line}>
      {s.members > 1 ? (
        <path d="M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 19.5c0-3 2.9-5 6.5-5s6.5 2 6.5 5M17 12a2.5 2.5 0 1 0 0-5M17.5 14.5c2 .5 4 2 4 4.5" />
      ) : s.isApp ? (
        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
      ) : (
        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6" />
      )}
    </g>
  );
}

/** Money falls into the eye from the top and leaves at the bottom. The wider the stream, the more money. */
function River({
  side,
  streams,
  biggest,
  labels,
  hideAmounts,
  picked,
  onPick,
}: {
  side: "in" | "out";
  streams: Stream[];
  biggest: number;
  labels: Record<string, string>;
  hideAmounts: boolean;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const color = side === "in" ? "var(--in)" : "var(--out)";
  const nodeY = side === "in" ? 58 : 394;
  return streams.map((s, i) => {
    const x = r1((360 / streams.length) * (i + 0.5));
    // Streams meet the eye side by side rather than all in one point.
    const meet = r1(CX + (i - (streams.length - 1) / 2) * 22);
    const edge = r1(side === "in" ? CY - Math.sqrt(R * R - (meet - CX) ** 2) : CY + Math.sqrt(R * R - (meet - CX) ** 2));
    const d =
      side === "in"
        ? `M${x} ${nodeY + 18}C${x} ${nodeY + 66} ${meet} ${edge - 50} ${meet} ${edge}`
        : `M${meet} ${edge}C${meet} ${edge + 50} ${x} ${nodeY - 66} ${x} ${nodeY - 18}`;
    const width = r1(3 + 19 * Math.sqrt(s.usd / biggest));
    const id = `${side}:${s.id}`;
    const faded = picked !== null && picked !== id;
    const label = labelOf(s, labels);
    const textY = side === "in" ? 18 : 430;
    return (
      <g
        key={id}
        role="button"
        tabIndex={0}
        aria-pressed={picked === id}
        aria-label={`${label}, ${formatMoney(s.usd, "USD", hideAmounts)} ${side === "in" ? "in" : "out"}`}
        onClick={() => onPick(id)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          onPick(id);
        }}
        className="cursor-pointer transition-opacity duration-300"
        opacity={faded ? 0.25 : 1}
      >
        <rect x={x - 42} y={side === "in" ? 0 : 370} width={84} height={84} fill="transparent" />
        <path d={d} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={width} strokeLinecap="round" className="flow-stream" />
        {[0, 1, 2].map((n) => (
          <circle key={n} r={Math.max(1.8, Math.min(4, width / 4))} fill={color} className="flow-drop">
            <animateMotion dur="2.7s" begin={`${-n * 0.9 - i * 0.35}s`} repeatCount="indefinite" path={d} />
          </circle>
        ))}
        <circle cx={x} cy={nodeY} r={19} fill={color} />
        <NodeIcon s={s} x={x} y={nodeY} />
        <text x={x} y={textY} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--text)">
          {clip(label)}
        </text>
        <text x={x} y={textY + 15} textAnchor="middle" fontSize="12.5" fontWeight="500" fill="var(--text-muted)">
          {formatMoney(s.usd, "USD", hideAmounts)}
        </text>
      </g>
    );
  });
}

function Flow({ activity, labels, hideAmounts, onAsk, onNamePerson, onSeeTransactions }: PageProps & { activity: Activity }) {
  const { ledger, readAt } = activity;
  const flows = useMemo(() => recentMonths(MONTHS, readAt).map((month) => ({ month, flow: flowOf(ledger, month) })), [ledger, readAt]);
  const [at, setAt] = useState(MONTHS - 1);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (at >= MONTHS - 1) setPlaying(false);
      else setAt(at + 1);
    }, PLAY_MS);
    return () => clearTimeout(t);
  }, [playing, at]);

  function show(i: number) {
    setPlaying(false);
    setPicked(null);
    setAt(i);
  }

  const { month, flow } = flows[at];
  const name = monthName(month);
  const current = at === MONTHS - 1;
  const net = flow.received - flow.sent;
  const moved = flow.received + flow.sent > 0;
  const biggest = Math.max(...flow.sources.map((s) => s.usd), ...flow.places.map((s) => s.usd), 0.01);
  const tallest = Math.max(...flows.flatMap((f) => [f.flow.received, f.flow.sent]), 0.01);
  const all = [...flow.sources.map((s) => ({ id: `in:${s.id}`, s, side: "in" as const })), ...flow.places.map((s) => ({ id: `out:${s.id}`, s, side: "out" as const }))];
  const detail = all.find((x) => x.id === picked);
  const before = flows.slice(0, MONTHS - 1).map((f) => f.flow.sent).filter((v) => v > 0);
  const usual = before.length ? [...before].sort((a, b) => a - b)[Math.floor(before.length / 2)] : null;
  const high = usual !== null && flow.sent > usual * 1.3;
  const money = (v: number) => formatMoney(v, "USD", hideAmounts);
  const thisMonth = current ? "this month" : `in ${name}`;

  return (
    <>
      <h2 className="type-title min-h-15 text-balance text-text" aria-live="polite">
        {!moved
          ? `No money moved ${thisMonth}.`
          : Math.abs(net) < 0.01
            ? `What came in ${thisMonth} went straight out.`
            : `${money(Math.abs(net))} more ${net > 0 ? "came in than went out" : "went out than came in"} ${thisMonth}${current ? ", so far" : ""}.`}
      </h2>

      <svg viewBox="0 0 360 452" className="-mx-2 mt-3 w-[calc(100%+16px)]" role="group" aria-label={`Money flow, ${name}`}>
        {moved && (
          <g key={month} className="iris-block-enter">
            <River side="in" streams={flow.sources} biggest={biggest} labels={labels} hideAmounts={hideAmounts} picked={picked} onPick={(id) => setPicked(picked === id ? null : id)} />
            <River side="out" streams={flow.places} biggest={biggest} labels={labels} hideAmounts={hideAmounts} picked={picked} onPick={(id) => setPicked(picked === id ? null : id)} />
          </g>
        )}
        {flow.swaps > 0 && (
          <g>
            <circle cx={CX} cy={CY} r={R + 12} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinecap="round" strokeDasharray="1 11" className="flow-orbit" />
            <text x={CX + R + 24} y={CY - 2} fontSize="12.5" fontWeight="600" fill="var(--text)">
              {flow.swaps} {flow.swaps === 1 ? "swap" : "swaps"}
            </text>
            <text x={CX + R + 24} y={CY + 14} fontSize="12" fontWeight="500" fill="var(--text-muted)">
              stays yours
            </text>
          </g>
        )}
        <circle cx={CX} cy={CY} r={R} fill="var(--accent)" />
        {FIBRES.map((f, i) => (
          <line key={i} {...f} stroke="var(--iris-fibre)" strokeWidth={2.2} strokeLinecap="round" />
        ))}
        <circle cx={CX} cy={CY} r={47} fill="var(--iris-pupil)" />
        <text x={CX} y={CY + 2} textAnchor="middle" fontSize={money(Math.abs(net)).length > 8 ? 16 : 20} fontWeight="700" fill="#FFFFFF">
          {money(Math.abs(net))}
        </text>
        <text x={CX} y={CY + 20} textAnchor="middle" fontSize="12" fontWeight="500" fill="#C9C5CE">
          {!moved ? "quiet" : net >= 0 ? "more in" : "more out"}
        </text>
      </svg>

      {detail ? (
        <div key={detail.id} className="iris-block-enter rounded-[20px] bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="type-headline min-w-0 truncate pt-2 text-text">{labelOf(detail.s, labels)}</p>
            <button type="button" onClick={() => setPicked(null)} aria-label="Close" className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-text-muted">
              <IconClose className="h-4 w-4" />
            </button>
          </div>
          <p className="type-body text-text-muted">
            {money(detail.s.usd)} {detail.side === "in" ? "in" : "out"}, in {detail.s.times} {detail.s.times === 1 ? "payment" : "payments"}.
            {detail.s.times > 1 && ` The biggest was ${money(detail.s.biggest)}.`}
          </p>
          {detail.s.address && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => onSeeTransactions(detail.s.address!)} className="h-11 rounded-full border border-border px-4 type-small text-text">
                See transactions
              </button>
              {!detail.s.name && !detail.s.isApp && !labels[detail.s.address] && (
                <button type="button" onClick={() => onNamePerson(detail.s.address!)} className="h-11 rounded-full border border-border px-4 type-small text-text">
                  Give them a name
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        moved && <p className="type-small text-center text-text-muted">Tap a stream to see what&apos;s in it.</p>
      )}

      <div className="mt-5 grid grid-cols-6 gap-1" role="radiogroup" aria-label="Month">
        {flows.map(({ month: m, flow: f }, i) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={i === at}
            aria-label={monthName(m)}
            onClick={() => show(i)}
            className={`flex flex-col items-center gap-1.5 rounded-[14px] py-2.5 ${i === at ? "bg-surface" : ""}`}
          >
            <span className="flex h-11 items-end gap-1" aria-hidden>
              <span className="w-2 rounded-full bg-in" style={{ height: `${Math.max(7, (f.received / tallest) * 100)}%`, opacity: i === at ? 1 : 0.45 }} />
              <span className="w-2 rounded-full bg-out" style={{ height: `${Math.max(7, (f.sent / tallest) * 100)}%`, opacity: i === at ? 1 : 0.45 }} />
            </span>
            <span className={`type-caption ${i === at ? "text-text" : "text-text-muted"}`}>{monthName(m, "short")}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          setPicked(null);
          setAt(0);
          setPlaying(true);
        }}
        disabled={playing}
        className="mt-2 flex h-12 w-full items-center justify-center gap-2 type-small font-semibold text-accent disabled:opacity-50"
      >
        <IconPlay />
        {playing ? "Playing your months" : "Play the months"}
      </button>

      {flow.unpriced > 0 && (
        <p className="type-small mt-3 text-text-muted">
          {flow.unpriced} {flow.unpriced === 1 ? "transfer" : "transfers"} of other tokens {flow.unpriced === 1 ? "isn't" : "aren't"} counted, because they have no price I trust.
        </p>
      )}
      <AskIris
        label={high ? `Ask Iris why ${name} was so high` : `Ask Iris about ${name}`}
        question={high ? `Why did I send more than usual in ${name} ${month.slice(0, 4)}?` : `What stands out about my money in ${name} ${month.slice(0, 4)}?`}
        onAsk={onAsk}
      />
    </>
  );
}

export function MoneyFlowSection(props: PageProps) {
  return (
    <Page title="Money Flow" walletAddress={props.walletAddress} onBack={props.onBack}>
      {(activity) => <Flow {...props} activity={activity} />}
    </Page>
  );
}
