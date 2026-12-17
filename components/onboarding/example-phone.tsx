"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { isMiniPay } from "@/lib/iris/minipay";
import { IconArrowUp, IconDocument } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";

interface Scene {
  ask: string;
  answer: string;
  rows?: [string, string][];
  link?: string;
  file?: string;
}

/** Made-up details, the same ones a real transaction has. MiniPay does not allow addresses on screen. */
function scenes(inMiniPay: boolean): Scene[] {
  return [
    {
      ask: "Get me the transaction where I sent 50 USDC",
      answer: "Found it. You sent 50 USDC on 12 November at 14:32.",
      rows: [
        ["Amount", "50.00 USDC"],
        ["From", inMiniPay ? "Your wallet" : "0x71c4…9a3e"],
        ["To", inMiniPay ? "Contact 4821" : "0xb20d…41f7"],
        ["Time", "12 Nov 2026, 14:32"],
        ["Network fee", "$0.002"],
        ["Status", "Completed"],
        ["Hash", "0x8f3a5d…e7c21d"],
      ],
      link: "View on block explorer",
    },
    {
      ask: "How much have I spent on fees this month?",
      answer: "12 cents so far, across 23 transactions.",
    },
    {
      ask: "Give me this month's transaction statement",
      answer: "Here's December, with all 23 transactions in it.",
      file: "December 2026.pdf",
    },
  ];
}

type Frame = { scene: number; phase: "type" | "think" | "answer"; n: number; ms: number };

const words = (s: string) => s.split(/(?<= )/);
/** Words in the answer, then one per detail, then the link or file. */
const unitsIn = (s: Scene) => words(s.answer).length + (s.rows?.length ?? 0) + (s.link || s.file ? 1 : 0);

function framesFor(all: Scene[]): Frame[] {
  return all.flatMap((s, scene) => {
    const frames: Frame[] = [{ scene, phase: "type", n: 0, ms: scene === 0 ? 700 : 1600 }];
    for (let n = 2; n < s.ask.length + 2; n += 2) frames.push({ scene, phase: "type", n, ms: n >= s.ask.length ? 350 : 55 });
    frames.push({ scene, phase: "think", n: 0, ms: 800 });
    const spoken = words(s.answer).length;
    for (let n = 1; n <= unitsIn(s); n++) frames.push({ scene, phase: "answer", n, ms: n < spoken ? 70 : 170 });
    return frames;
  });
}

function Reply({ scene, units }: { scene: Scene; units: number }) {
  const said = words(scene.answer);
  const rows = scene.rows?.slice(0, Math.max(0, units - said.length)) ?? [];
  const complete = units >= unitsIn(scene);
  return (
    <div className="space-y-2">
      <p className="text-pretty text-[13px] leading-[18px] text-text">{said.slice(0, units).join("")}</p>
      {rows.length > 0 && (
        <dl className="space-y-1.5 rounded-[14px] bg-surface p-3 text-[12px] leading-4">
          {rows.map(([k, v]) => (
            <div key={k} className="iris-line-in flex justify-between gap-3">
              <dt className="text-text-muted">{k}</dt>
              <dd className="text-right tabular-nums text-text">{v}</dd>
            </div>
          ))}
          {scene.link && complete && <p className="iris-line-in pt-1 text-center font-semibold text-accent">{scene.link}</p>}
        </dl>
      )}
      {scene.file && complete && (
        <p className="iris-line-in flex items-center gap-2.5 rounded-[14px] bg-surface p-2.5 text-[13px] font-semibold text-text">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] text-[#101010]" style={{ background: "var(--tint-statements)" }}>
            <IconDocument className="h-4 w-4" />
          </span>
          {scene.file}
        </p>
      )}
    </div>
  );
}

/** A phone with someone texting Iris. Plays once, then it can be scrolled. */
export function ExamplePhone() {
  const all = useMemo(() => scenes(isMiniPay()), []);
  const frames = useMemo(() => framesFor(all), [all]);
  const [at, setAt] = useState(0);
  const feed = useRef<HTMLDivElement>(null);
  const last = frames.length - 1;
  const { scene, phase, n } = frames[at];
  const finished = at === last;

  useEffect(() => {
    if (at >= last) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setAt(still ? last : at + 1), still ? 0 : frames[at].ms);
    return () => clearTimeout(t);
  }, [at, last, frames]);

  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" });
  }, [at]);

  const draft = phase === "type" ? all[scene].ask.slice(0, n) : "";

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[352px] flex-1 flex-col overflow-hidden rounded-[38px] border-[6px] border-border bg-bg" role="img" aria-label="An example of someone texting Iris: they ask for a transaction, their fees and a statement, and Iris answers each one">
      <div className="relative flex h-8 shrink-0 items-center justify-between px-5 text-[11px] font-semibold text-text" aria-hidden>
        <span>9:41</span>
        <span className="absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-full bg-border" />
        <span className="flex h-2.5 w-5 rounded-[3px] border border-text-muted p-px">
          <span className="w-3/4 rounded-[1px] bg-text" />
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 pb-2 pt-1" aria-hidden>
        <IrisGlyph size={24} state={phase === "think" ? "thinking" : "idle"} />
        <span className="text-[14px] font-bold text-text">Iris</span>
      </div>

      <div ref={feed} className={`min-h-0 flex-1 space-y-3 px-3.5 py-3 ${finished ? "overflow-y-auto" : "overflow-hidden"}`} aria-hidden>
        {all.slice(0, scene + 1).map((s, i) => {
          const past = i < scene;
          if (!past && phase === "type") return null;
          return (
            <div key={s.ask} className="space-y-3">
              <p className="iris-line-in ml-auto w-fit max-w-[84%] text-balance rounded-[18px] rounded-br-[5px] bg-bubble px-3 py-2 text-[13px] leading-[18px] text-on-bubble">{s.ask}</p>
              {!past && phase === "think" ? <IrisGlyph size={24} state="thinking" /> : <Reply scene={s} units={past ? unitsIn(s) : n} />}
            </div>
          );
        })}
      </div>

      <div className="m-2.5 mt-1 flex shrink-0 items-end gap-2 rounded-[20px] bg-surface py-1.5 pl-3.5 pr-1.5" aria-hidden>
        <span className={`min-w-0 flex-1 self-center text-[13px] leading-[17px] ${draft ? "text-text" : "text-text-muted"}`}>{draft || "Ask Iris"}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${draft ? "bg-accent text-on-accent" : "bg-bg text-text-muted"}`}>
          <IconArrowUp className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}
