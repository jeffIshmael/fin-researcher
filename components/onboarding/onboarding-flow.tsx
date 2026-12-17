"use client";

import { useRef, useState } from "react";
import { INTRO_BODY, INTRO_PROMISE, INTRO_TITLE } from "@/lib/iris/voice";
import { IconShield } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { TOPICS, TopicIcon, type TopicId } from "@/components/iris/topics";
import { ExamplePhone } from "@/components/onboarding/example-phone";
import { Pages } from "@/components/onboarding/pages";

const ABOUT: TopicId[] = ["spending", "flow", "recurring", "transactions", "fees"];

/** Two pages before any wallet is read: who Iris is, and Iris at work. Everything shown is an example. */
export function OnboardingFlow({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const eyeRef = useRef<HTMLDivElement>(null);

  // The eye follows the finger. Set straight on the element so React does not re-render on every move.
  function gaze(x: number, y: number) {
    const clamp = (n: number) => String(Math.max(-9, Math.min(9, n)));
    rootRef.current?.style.setProperty("--gx", clamp(x));
    rootRef.current?.style.setProperty("--gy", clamp(y));
  }
  function lookAt(x: number, y: number) {
    const eye = eyeRef.current?.getBoundingClientRect();
    if (eye) gaze((x - (eye.left + eye.width / 2)) / 16, (y - (eye.top + eye.height / 2)) / 22);
  }

  return (
    <div
      ref={rootRef}
      className="h-full"
      onPointerDown={(e) => lookAt(e.clientX, e.clientY)}
      onPointerMove={(e) => lookAt(e.clientX, e.clientY)}
      onPointerUp={() => gaze(0, 0)}
      onPointerCancel={() => gaze(0, 0)}
    >
      <Pages index={page} count={2} onIndex={setPage} button={page === 1 ? "Show me my wallet" : "Next"} onButton={() => (page === 1 ? onDone() : setPage(1))}>
        <div key={page} className="iris-block-enter flex min-h-0 flex-1 flex-col">
          {page === 0 ? (
            <>
              <div className="flex flex-1 items-center pb-4">
                <div ref={eyeRef}>
                  <IrisGlyph size="clamp(112px, 24dvh, 184px)" state="idle" ariaLabel="Iris" />
                </div>
              </div>
              <h1 className="type-display text-balance text-text">{INTRO_TITLE}</h1>
              <p className="type-body mt-3 text-text-muted">{INTRO_BODY}</p>
              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2.5">
                {ABOUT.map((id) => (
                  <li key={id} className="flex items-center gap-2 type-small text-text">
                    <TopicIcon id={id} />
                    {TOPICS[id].label}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h1 className="type-display text-text">Just ask me.</h1>
              <div className="mt-4 flex min-h-0 flex-1 flex-col">
                <ExamplePhone />
              </div>
              <p className="-mb-3 mt-4 flex items-center justify-center gap-2 type-small text-text-muted">
                <IconShield className="h-4 w-4 shrink-0 text-accent" />
                {INTRO_PROMISE}
              </p>
            </>
          )}
        </div>
      </Pages>
    </div>
  );
}
