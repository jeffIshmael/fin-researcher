"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CARD_YEAR, cardOf, isWholeReview, packCard } from "@/lib/iris/recap/card";
import { LOOK } from "@/lib/iris/recap/eye";
import { momentImage } from "@/lib/iris/recap/moment-image";
import { dateOf, momentsOf, toned, whyOf, type Moment, type Tones } from "@/lib/iris/recap/story";
import type { YearReview } from "@/lib/wallet-data/insights";
import { IconClose } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { SharePanel } from "@/components/iris/recap/share-panel";
import { YearEye } from "@/components/iris/recap/year-eye";

const recapLink = (y: YearReview, amounts: boolean) => `${window.location.origin}/2026/${packCard(cardOf(y, amounts))}`;
const captionFor = (line: string) => `${line} See your year on Celo with Iris:`;

function Toned({ text, tones }: { text: string; tones?: Tones }) {
  return toned(text, tones).map((p, i) => (
    <span key={i} style={p.color ? { color: p.color, fontWeight: 800 } : undefined}>
      {p.text}
    </span>
  ));
}

/** One moment, ready to send. */
function ShareMoment({ review, moment, onClose, onToast }: { review: YearReview; moment: Moment; onClose: () => void; onToast: (msg: string) => void }) {
  const [amounts, setAmounts] = useState(false);
  const [made, setMade] = useState<{ line: string; picture: Blob | null } | null>(null);
  const mine = moment.mine!;
  const line = mine(amounts);

  useEffect(() => {
    let gone = false;
    void momentImage(review, moment.id, line, moment.mineTones).then((picture) => !gone && setMade({ line, picture }));
    return () => {
      gone = true;
    };
  }, [review, moment.id, moment.mineTones, line]);

  return (
    <div className="iris-sheet-in absolute inset-0 z-10 flex flex-col overflow-y-auto bg-bg px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(6px,env(safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label="Share this">
      <div className="-mr-3 flex h-12 shrink-0 items-center justify-between">
        <h2 className="type-headline text-text">Share this</h2>
        <button type="button" onClick={onClose} aria-label="Back to your recap" className="flex h-11 w-11 items-center justify-center rounded-full text-text">
          <IconClose />
        </button>
      </div>
      <SharePanel
        key={line}
        picture={made?.line === line ? made.picture : null}
        fileName={`my-2026-${moment.id}.png`}
        caption={captionFor(line)}
        link={recapLink(review, false)}
        amounts={amounts}
        onAmounts={mine(true) !== mine(false) ? setAmounts : undefined}
        onToast={onToast}
      />
    </div>
  );
}

/** The last page: who they were this year, and the card that says so. */
function Ending({ review, onToast }: { review: YearReview; onToast: (msg: string) => void }) {
  const [amounts, setAmounts] = useState(false);
  const [made, setMade] = useState<{ link: string; picture: Blob } | null>(null);
  const [failed, setFailed] = useState(false);
  const link = recapLink(review, amounts);
  const who = review.personality;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${link}/card`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setMade({ link, picture: await res.blob() });
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [link]);

  const through = review.days.findLastIndex((d) => d[2] > 0);
  return (
    <div className="iris-block-enter relative flex min-h-0 flex-1 flex-col overflow-y-auto">
      <p className="type-body text-text-muted">That was your {review.year}.</p>
      <h1 className="type-title mt-0.5 text-text">{who ? `You're ${who.name}.` : "And you're just getting started."}</h1>
      {who && <p className="type-small mt-1 text-text-muted">{who.why}</p>}
      <div className="mt-3 flex flex-1 flex-col">
        <SharePanel
          picture={made?.link === link ? made.picture : null}
          fileName="my-2026-with-iris.png"
          caption={captionFor(who ? `In ${review.year} I was ${who.name}.` : `My ${review.year} in money.`)}
          link={link}
          saveUrl={`${link}/card?save`}
          amounts={amounts}
          onAmounts={setAmounts}
          onToast={onToast}
        />
      </div>
      {failed && <p className="pt-3 text-center type-caption text-text-muted">I couldn&apos;t make the picture just now. The link still works.</p>}
      <p className="pt-4 text-center type-caption text-text-muted">
        {review.complete ? `Counted up to ${dateOf(review.year, through)}.` : "This wallet is very busy, so I used its most recent payments."} Swaps and moves between your own tokens are left out.
        {review.usesCelo && " CELO is counted at today's price."}
      </p>
    </div>
  );
}

/** The last page of another wallet's year, or of an older one: what stood out, without a card to share. */
function PlainEnding({ review, own, onClose }: { review: YearReview; own: boolean; onClose: () => void }) {
  const card = cardOf(review, false);
  const facts = [
    ["Payments", card.payments.toLocaleString("en-US")],
    ["Days active", String(card.activeDays)],
    ...(card.month ? [["Busiest month", card.month]] : []),
    ...(card.token ? [["Go-to token", card.token]] : []),
  ];
  return (
    <div className="iris-block-enter relative flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="flex min-h-[180px] flex-1 items-center">
        <IrisGlyph size={160} state="happy" />
      </div>
      <p className="type-body text-text-muted">That was {own ? "your" : "this wallet's"} {review.year}.</p>
      <h1 className="mt-1 text-[32px] font-extrabold leading-[35px] tracking-[-0.02em]">{`${own ? "You're" : "It's"} ${review.personality?.name ?? "just getting started"}.`}</h1>
      {review.personality && <p className="type-body mt-2 text-text-muted">{whyOf(review.personality.why, own)}</p>}
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="type-small text-text-muted">{k}</dt>
            <dd className="type-title">{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={onClose} className="mt-7 h-14 w-full shrink-0 rounded-full bg-accent type-body font-semibold text-on-accent">
        Back to the chat
      </button>
      <p className="pt-3 text-center type-caption text-text-muted">
        From public payments on Celo. {review.complete ? "" : "This wallet is very busy, so only its most recent payments are in here. "}{!own && "Iris can\u2019t tell who owns a wallet."}
      </p>
    </div>
  );
}

export function WrappedViewer({
  walletAddress,
  year,
  ownWallet,
  labels,
  hideAmounts,
  onNamePerson,
  onClose,
  onToast,
}: {
  walletAddress: string;
  year: number;
  /** The person watching. Their own year speaks to them; another wallet's is told from the outside. */
  ownWallet: string;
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
  const [sharing, setSharing] = useState(false);
  const press = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wrapped", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ walletAddress, year, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const body: unknown = await res.json();
        if (!res.ok || !isWholeReview(body)) throw new Error();
        setReview(body);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [walletAddress, year, attempt]);

  const own = walletAddress.toLowerCase() === ownWallet.toLowerCase();
  const viewer = own ? null : ownWallet;
  const moments = useMemo(() => (review && review.payments > 0 ? momentsOf(review, labels, viewer) : []), [review, labels, viewer]);
  const count = moments.length + 1;
  const moment = moments[index] as Moment | undefined;
  const ending = moments.length > 0 && !moment;
  const look = LOOK[moment?.id ?? "end"];
  const words = moment?.say(!hideAmounts);
  const next = () => setIndex((i) => Math.min(count - 1, i + 1));
  const back = () => setIndex((i) => Math.max(0, i - 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") {
        if (sharing) setSharing(false);
        else onClose();
      }
      if (sharing) return;
      if (e.key === "ArrowRight") setIndex((i) => Math.min(count - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, count, sharing]);

  const message = failed
    ? { eye: "idle" as const, title: "I couldn't look back just now.", body: "The public records didn't answer. Try again in a moment." }
    : review && moments.length === 0
      ? { eye: "idle" as const, title: `${year} was quiet here.`, body: "I couldn't find any payments that year. Come back once this wallet has a story." }
      : { eye: "thinking" as const, title: own ? `Opening your ${year}` : `Opening this wallet's ${year}`, body: "I'm reading every payment since January." };
  const atTop = moment?.id === "fees";
  const pill = "h-11 rounded-full border border-current px-5 type-small font-semibold";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${year} Wrapped`}
      className="iris-story iris-block-enter absolute inset-0 z-40 select-none overflow-hidden"
      style={{ background: look.bg, color: look.ink } as CSSProperties}
      onPointerDown={() => {
        press.current = Date.now();
        setHeld(true);
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onClick={(e) => {
        // A long press only pauses. Buttons do their own thing.
        if (!moment || sharing || (e.target as HTMLElement).closest("button") || Date.now() - press.current > 350) return;
        const box = e.currentTarget.getBoundingClientRect();
        if ((e.clientX - box.left) / box.width < 0.3) back();
        else next();
      }}
    >
      {review && moments.length > 0 && <YearEye review={review} moment={moment?.id ?? "end"} />}

      <div className="relative flex h-full flex-col px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(10px,env(safe-area-inset-top))]">
        <div className="-mr-3 flex h-11 shrink-0 items-center gap-3">
          <div className="flex flex-1 gap-1" aria-hidden>
            {moments.length > 0 &&
              Array.from({ length: count }, (_, i) => (
                <span key={i} className="iris-bar-track h-[3px] flex-1 overflow-hidden rounded-full">
                  {i < index || (i === index && ending) ? (
                    <span className="block h-full w-full bg-current" />
                  ) : i === index ? (
                    // The bar is the clock: when it is full, the story moves on. It waits while a finger is down or something needs an answer.
                    <span key={index} className="iris-story-clock block h-full w-full bg-current" style={{ animationPlayState: held || sharing || moment?.unnamed ? "paused" : "running" }} onAnimationEnd={next} />
                  ) : null}
                </span>
              ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
            <IconClose />
          </button>
        </div>

        {moments.length === 0 && (
          <div className="flex flex-1 flex-col" role="status">
            <div className="flex flex-1 items-center">
              <IrisGlyph size={168} state={message.eye} ariaLabel="Iris" />
            </div>
            <h1 className="type-display">{message.title}</h1>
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

        {moment && words && (
          <div key={moment.id} className={`flex min-h-0 flex-1 flex-col ${atTop ? "pt-5" : "justify-end"}`}>
            {moment.lead && <p className="iris-line-in type-body mb-1.5 opacity-80">{moment.lead}</p>}
            <h1 className="iris-line-in text-balance text-[32px] font-extrabold leading-[35px] tracking-[-0.02em]" style={{ animationDelay: "180ms" }}>
              <Toned text={words.title} tones={words.tones} />
            </h1>
            {words.body && (
              <p className="iris-line-in type-body mt-3 opacity-85" style={{ animationDelay: "420ms" }}>
                <Toned text={words.body} tones={words.bodyTones} />
              </p>
            )}
            <div className={`flex h-11 shrink-0 gap-2 ${atTop ? "mt-auto" : "mt-5"}`}>
              {moment.mine && (
                <button type="button" onClick={() => setSharing(true)} className={pill}>
                  Share this
                </button>
              )}
              {moment.unnamed && (
                <button type="button" onClick={() => onNamePerson(moment.unnamed!)} className={pill}>
                  I know who that is
                </button>
              )}
            </div>
          </div>
        )}

        {ending && review && (own && year === CARD_YEAR ? <Ending review={review} onToast={onToast} /> : <PlainEnding review={review} own={own} onClose={onClose} />)}
      </div>

      {sharing && moment && review && <ShareMoment review={review} moment={moment} onClose={() => setSharing(false)} onToast={onToast} />}
    </div>
  );
}
