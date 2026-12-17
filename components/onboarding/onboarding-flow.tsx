"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_BODY, INTRO_EXAMPLE, INTRO_PROMISE, INTRO_TITLE } from "@/lib/iris/voice";
import { IconShield } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { HowIrisKnowsSection } from "@/components/iris/sections/how-iris-knows-section";

/** Meeting Iris: one page, before any wallet is read. */
export function OnboardingFlow({ onDone }: { onDone: () => void }) {
  const [explaining, setExplaining] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const eyeRef = useRef<HTMLDivElement>(null);

  // Set straight on the element, so React does not re-render on every move.
  function gaze(x: number, y: number) {
    const clamp = (n: number) => String(Math.max(-9, Math.min(9, n)));
    rootRef.current?.style.setProperty("--gx", clamp(x));
    rootRef.current?.style.setProperty("--gy", clamp(y));
  }
  /** The eye follows the finger. */
  function lookAt(x: number, y: number) {
    const eye = eyeRef.current?.getBoundingClientRect();
    if (eye) gaze((x - (eye.left + eye.width / 2)) / 16, (y - (eye.top + eye.height / 2)) / 22);
  }

  // She glances at the example while it appears, then back at the person.
  useEffect(() => {
    const down = setTimeout(() => gaze(3, 9), 250);
    const up = setTimeout(() => gaze(0, 0), 1700);
    return () => {
      clearTimeout(down);
      clearTimeout(up);
    };
  }, []);

  if (explaining) return <HowIrisKnowsSection onBack={() => setExplaining(false)} />;

  return (
    <div
      ref={rootRef}
      className="iris-block-enter flex h-full flex-col overflow-y-auto bg-bg px-6 pb-[max(8px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))]"
      onPointerDown={(e) => lookAt(e.clientX, e.clientY)}
      onPointerMove={(e) => lookAt(e.clientX, e.clientY)}
      onPointerUp={() => gaze(0, 0)}
      onPointerCancel={() => gaze(0, 0)}
    >
      <div className="flex flex-1 items-center pb-4">
        <div ref={eyeRef}>
          <IrisGlyph size="clamp(84px, 20dvh, 164px)" state="idle" ariaLabel="Iris" />
        </div>
      </div>

      <h1 className="iris-hello text-balance text-text">{INTRO_TITLE}</h1>
      <p className="type-body mt-2 text-text-muted">{INTRO_BODY}</p>

      <figure className="mt-4 rounded-[20px] border border-border p-3.5">
        <figcaption className="type-caption text-text-muted">Here&apos;s something you can ask</figcaption>
        <p className="iris-line-in ml-auto mt-2 w-fit max-w-[88%] rounded-[18px] rounded-br-[5px] bg-bubble px-3.5 py-2 type-small text-on-bubble" style={{ animationDelay: "450ms" }}>
          {INTRO_EXAMPLE.ask}
        </p>
        <p className="iris-line-in mt-2 max-w-[92%] type-small text-text" style={{ animationDelay: "1150ms" }}>
          {INTRO_EXAMPLE.answer}
        </p>
      </figure>

      <p className="mt-4 flex items-start gap-2.5 type-small text-text-muted">
        <IconShield className="mt-px h-5 w-5 shrink-0 text-accent" />
        <span>Your wallet stays yours. {INTRO_PROMISE}</span>
      </p>
      <button type="button" onClick={onDone} className="mt-4 h-14 w-full shrink-0 rounded-full bg-accent type-body font-semibold text-on-accent">
        Show me my wallet
      </button>
      <button type="button" onClick={() => setExplaining(true)} className="h-11 w-full shrink-0 type-small text-text-muted">
        How Iris works
      </button>
    </div>
  );
}
