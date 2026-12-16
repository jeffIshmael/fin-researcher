"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { YearReview } from "@/lib/wallet-data/insights";
import { formatFee, formatMoney, resolvePersonLabel } from "@/lib/iris/adapter";
import { renderWrappedSharePng, shareFacts } from "@/lib/iris/share-card";
import { IconClose } from "@/components/iris/icons";
import { IrisChart } from "@/components/iris/iris-chart";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { BarChartCard } from "@/components/iris/blocks/message-blocks";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SLIDE_MS = 7000;

const longDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const times = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

interface Slide {
  id: string;
  art?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}

/** Only says what the year's payments show. A slide with nothing to say is left out. */
function buildSlides(y: YearReview, labels: Record<string, string>, hide: boolean, onNamePerson: (a: string) => void): Slide[] {
  const usd = (n: number) => formatMoney(n, "USD", hide);
  const slides: Slide[] = [
    {
      id: "open",
      art: <IrisGlyph size={184} state="wake" />,
      title: `Your ${y.year}, seen.`,
      body: `${times(y.payments, "payment")} on ${times(y.activeDays, "different day")}. Here's what they say about you.`,
    },
  ];

  if (y.received + y.sent > 0) {
    const net = y.received - y.sent;
    slides.push({
      id: "flow",
      art: hide ? (
        <IrisChart parts={[]} center="••••" caption="hidden" label="Amounts hidden" />
      ) : (
        <IrisChart
          parts={[
            { share: y.received / (y.received + y.sent), color: "var(--in)" },
            { share: y.sent / (y.received + y.sent), color: "var(--out)" },
          ]}
          center={formatMoney(net)}
          caption={net >= 0 ? "more in" : "more out"}
          label={`${formatMoney(y.received)} in, ${formatMoney(y.sent)} out`}
        />
      ),
      title: `${usd(y.received)} came in. ${usd(y.sent)} went out.`,
      body:
        net >= 0
          ? `${usd(net)} more came in than went out.`
          : `You sent ${usd(net)} more than you received, so some of it was already yours.`,
    });
  }

  if (y.top) {
    const t = y.top;
    const named = Boolean(labels[t.address.toLowerCase()] || t.name);
    const name = resolvePersonLabel(t.address, t.name ?? undefined, labels);
    slides.push({
      id: "person",
      art: <IrisChart parts={[{ share: t.share, color: "var(--accent)" }]} center={`${Math.round(t.share * 100)}%`} caption="of what you sent" label={`${Math.round(t.share * 100)}% of what you sent`} />,
      title: named ? `${name} was your number one.` : `One ${t.isApp ? "app" : "person"} was your number one.`,
      body: `You sent ${t.isApp ? "it" : "them"} ${usd(t.usd)} in ${times(t.times, "payment")}.${
        named ? "" : ` Not sure who? The last one was ${usd(t.lastUsd)} on ${longDate(t.lastAt)}.`
      }`,
      action:
        !named && !t.isApp ? (
          <button type="button" onClick={() => onNamePerson(t.address)} className="h-12 rounded-full border border-border px-5 type-body text-text">
            I know who that is
          </button>
        ) : undefined,
    });
  }

  if (y.fees.transactions > 0) {
    const pct = y.fees.percentOfSent;
    slides.push({
      id: "fees",
      art: (
        <IrisChart
          parts={[{ share: 1, color: "var(--tint-fees)" }]}
          ticks={Math.min(120, Math.max(12, y.fees.transactions))}
          center={formatFee(y.fees.usd, hide)}
          caption="in fees"
          label="Network fees this year"
        />
      ),
      title: `${times(y.fees.transactions, "transaction")} cost you ${formatFee(y.fees.usd, hide)} in network fees.`,
      body: pct === null ? undefined : `That's ${pct < 0.01 ? "less than 0.01%" : `${pct}%`} of everything you sent.`,
    });
  }

  if (y.biggest && y.payments >= 3) {
    const b = y.biggest;
    slides.push({
      id: "biggest",
      title: `Your biggest moment: ${usd(b.usd)} on ${longDate(b.at)}.`,
      body: `It went to ${resolvePersonLabel(b.address, b.name ?? undefined, labels)}. Worth it?`,
      art: <p className="text-[72px] font-bold leading-none tracking-tight text-out tabular-nums">{hide ? "••••" : `$${Math.round(b.usd).toLocaleString("en-US")}`}</p>,
    });
  }

  if (y.busiestMonth !== null && y.months.filter((m) => m.in + m.out > 0).length >= 3) {
    slides.push({
      id: "months",
      art: (
        <div className="w-full">
          <BarChartCard
            title="Money moved each month"
            hideAmounts={hide}
            bars={y.months.map((m, i) => ({ label: MONTHS[i][0], value: m.in + m.out, highlight: i === y.busiestMonth }))}
          />
        </div>
      ),
      title: `${MONTHS[y.busiestMonth]} was the big one.`,
      body: `${usd(y.months[y.busiestMonth].in)} in and ${usd(y.months[y.busiestMonth].out)} out, more than any other month.`,
    });
  }

  if (y.busiestWeekday !== null && y.payments >= 10) {
    slides.push({
      id: "weekday",
      art: (
        <div className="w-full">
          <BarChartCard
            title="Payments by day"
            money={false}
            bars={y.weekdays.map((v, i) => ({ label: WEEKDAYS[i].slice(0, 3), value: v, highlight: i === y.busiestWeekday }))}
          />
        </div>
      ),
      title: `${WEEKDAYS[y.busiestWeekday]} is when your money moves.`,
      body: y.lateNight >= 3 ? `And ${times(y.lateNight, "payment")} happened after midnight. Go to sleep.` : undefined,
    });
  }

  if (y.tiny >= 5) {
    slides.push({
      id: "tiny",
      art: <p className="text-[96px] font-bold leading-none tracking-tight text-accent tabular-nums">{y.tiny}</p>,
      title: `${y.tiny} payments were under a dollar.`,
      body: `Together they came to ${usd(y.tinyUsd)}. Small things add up.`,
    });
  }

  if (y.personality) {
    slides.push({
      id: "personality",
      art: <IrisGlyph size={184} state="happy" />,
      title: `You're ${y.personality.name}.`,
      body: y.personality.why,
    });
  }
  return slides;
}

function Toggle({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex min-h-12 items-center justify-between">
      <span className="type-body text-text">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onToggle}
        className={`h-8 w-14 rounded-full border p-[3px] transition-colors ${on ? "border-accent bg-accent" : "border-border bg-bg"}`}
      >
        <span className={`block h-6 w-6 rounded-full transition-transform ${on ? "translate-x-6 bg-on-accent" : "bg-text-muted"}`} />
      </button>
    </div>
  );
}

export function WrappedViewer({
  walletAddress,
  labels,
  hideAmounts,
  onNamePerson,
  onClose,
  onToast,
}: {
  walletAddress: string;
  labels: Record<string, string>;
  hideAmounts: boolean;
  onNamePerson: (address: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const [review, setReview] = useState<YearReview | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [shareAmounts, setShareAmounts] = useState(false);
  const [shareName, setShareName] = useState(false);
  const press = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wrapped", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ walletAddress, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setReview((await res.json()) as YearReview);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [walletAddress, attempt]);

  const slides = useMemo(
    () => (review && review.payments > 0 ? buildSlides(review, labels, hideAmounts, onNamePerson) : []),
    [review, labels, hideAmounts, onNamePerson],
  );
  const count = slides.length + 1;
  const sharing = slides.length > 0 && index === slides.length;
  const slide = slides[index];

  useEffect(() => {
    // Waits on the share page, while a finger is down, and where there is something to answer.
    if (!slide || held || slide.action) return;
    const t = setTimeout(() => setIndex((i) => Math.min(count - 1, i + 1)), SLIDE_MS);
    return () => clearTimeout(t);
  }, [slide, held, count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(count - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, count]);

  const topName = review?.top ? (labels[review.top.address.toLowerCase()] ?? review.top.name) : null;

  async function share() {
    if (!review) return;
    const blob = await renderWrappedSharePng(review, { showAmounts: shareAmounts, name: shareName ? topName : null });
    if (!blob) return onToast("Couldn't make the picture. Try again.");
    const file = new File([blob], `iris-${review.year}-wrapped.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    onToast("Picture saved");
  }

  const message = failed
    ? { eye: "idle" as const, title: "I couldn't look back just now.", body: "The public records didn't answer. Try again in a moment." }
    : review && slides.length === 0
      ? { eye: "idle" as const, title: "2026 was quiet here.", body: "I couldn't find any payments this year. Come back once this wallet has a story." }
      : { eye: "thinking" as const, title: "Looking back at your 2026", body: "Reading every payment since January." };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="2026 Wrapped"
      className="iris-block-enter absolute inset-0 z-40 flex select-none flex-col bg-bg px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(10px,env(safe-area-inset-top))]"
      onPointerDown={() => {
        press.current = Date.now();
        setHeld(true);
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onClick={(e) => {
        // A long press only pauses. Buttons do their own thing.
        if (!slide || (e.target as HTMLElement).closest("button") || Date.now() - press.current > 350) return;
        const box = e.currentTarget.getBoundingClientRect();
        const back = (e.clientX - box.left) / box.width < 0.3;
        setIndex((i) => (back ? Math.max(0, i - 1) : Math.min(count - 1, i + 1)));
      }}
    >
      <div className="-mr-3 flex h-11 shrink-0 items-center gap-3">
        <div className="flex flex-1 gap-1" aria-hidden>
          {slides.length > 0 &&
            Array.from({ length: count }, (_, i) => (
              <span key={i} className={`h-[3px] flex-1 rounded-full transition-colors ${i <= index ? "bg-accent" : "bg-border"}`} />
            ))}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text">
          <IconClose />
        </button>
      </div>

      {slides.length === 0 && (
        <div className="flex flex-1 flex-col" role="status">
          <div className="flex flex-1 items-center">
            <IrisGlyph size={168} state={message.eye} ariaLabel="Iris" />
          </div>
          <h1 className="type-display text-text">{message.title}</h1>
          <p className="type-body mb-8 mt-2 text-text-muted">{message.body}</p>
          {failed && (
            <button
              type="button"
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
              className="h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {slide && (
        <div key={slide.id} className="iris-block-enter flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 items-center">{slide.art}</div>
          <h1 className="iris-finding text-text">{slide.title}</h1>
          {slide.body && <p className="type-body mt-3 text-text-muted">{slide.body}</p>}
          <div className="flex min-h-20 items-center">{slide.action}</div>
        </div>
      )}

      {sharing && review && (
        <div className="iris-block-enter flex min-h-0 flex-1 flex-col overflow-y-auto">
          <h1 className="type-display mt-2 text-text">That&apos;s a wrap.</h1>
          <div className="mt-4 rounded-[24px] bg-accent p-5 text-on-accent">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-on-accent">
                <IrisGlyph size={36} state="happy" />
              </span>
              <p className="type-small">My 2026 with Iris</p>
            </div>
            <p className="mt-3 text-[28px] font-bold leading-[32px] tracking-tight">{review.personality?.name ?? "Just getting started"}</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              {shareFacts(review, { showAmounts: shareAmounts, name: shareName ? topName : null }).map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="type-caption">{k}</dt>
                  <dd className="truncate type-headline font-bold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-3">
            <Toggle label="Show my amounts" on={shareAmounts} onToggle={() => setShareAmounts(!shareAmounts)} />
            {topName && <Toggle label="Show my number one's name" on={shareName} onToggle={() => setShareName(!shareName)} />}
          </div>
          <div className="mt-auto pt-3">
            <button type="button" onClick={() => void share()} className="h-14 w-full rounded-full bg-accent type-body font-semibold text-on-accent">
              Share my 2026
            </button>
            {!review.complete && (
              <p className="pt-3 text-center type-caption text-text-muted">This wallet is very busy, so I used your most recent payments.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
