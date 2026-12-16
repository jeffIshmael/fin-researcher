"use client";

import { useRef, useState } from "react";
import { INTRO_BODY, INTRO_PROMISE, INTRO_TITLE } from "@/lib/iris/voice";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { TOPICS, TopicIcon, type TopicId } from "@/components/iris/topics";
import { IrisChart } from "@/components/iris/iris-chart";
import { ExamplePhone } from "@/components/onboarding/example-phone";
import { Pages } from "@/components/onboarding/pages";

const ABOUT: TopicId[] = ["spending", "flow", "recurring", "transactions", "fees"];

/** Three pages about Iris, before any wallet is read. Everything shown is an example. */
export function OnboardingFlow({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const eyeRef = useRef<HTMLDivElement>(null);

  // The eye follows the finger. Set straight on the element so React does not re-render on every move.
  function lookAt(x: number, y: number) {
    const eye = eyeRef.current?.getBoundingClientRect();
    if (!eye) return;
    const clamp = (n: number) => Math.max(-9, Math.min(9, n));
    rootRef.current?.style.setProperty("--gx", String(clamp((x - (eye.left + eye.width / 2)) / 16)));
    rootRef.current?.style.setProperty("--gy", String(clamp((y - (eye.top + eye.height / 2)) / 22)));
  }
  function lookAhead() {
    rootRef.current?.style.setProperty("--gx", "0");
    rootRef.current?.style.setProperty("--gy", "0");
  }

  return (
    <div
      ref={rootRef}
      className="h-full"
      onPointerDown={(e) => lookAt(e.clientX, e.clientY)}
      onPointerMove={(e) => lookAt(e.clientX, e.clientY)}
      onPointerUp={lookAhead}
      onPointerCancel={lookAhead}
    >
      <Pages
        index={page}
        count={3}
        onIndex={setPage}
        button={page === 2 ? "Proceed" : "Next"}
        onButton={() => (page === 2 ? onDone() : setPage(page + 1))}
      >
        <div key={page} className="iris-block-enter flex min-h-0 flex-1 flex-col">
          {page === 0 && (
            <>
              <div className="flex flex-1 items-center">
                <div ref={eyeRef}>
                  <IrisGlyph size={168} state="idle" ariaLabel="Iris" />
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
          )}
          {page === 1 && (
            <>
              <h1 className="type-display text-text">Just ask me.</h1>
              <div className="mt-4 flex min-h-0 flex-1 flex-col">
                <ExamplePhone />
              </div>
            </>
          )}
          {page === 2 && (
            <>
              <div className="flex min-h-0 flex-1 items-center">
                <IrisChart parts={[{ share: 1, color: "var(--accent)" }]} center="?" caption="your wallet" label="What is in your wallet?" />
              </div>
              <h1 className="type-display text-balance text-text">Now, let&apos;s see what your wallet says about you.</h1>
              <p className="type-body mt-3 text-text-muted">
                I&apos;ll go through your last 90 days and show you what stands out. You might be surprised.
              </p>
              <p className="type-small mt-4 text-text-muted">{INTRO_PROMISE}</p>
            </>
          )}
        </div>
      </Pages>
    </div>
  );
}
