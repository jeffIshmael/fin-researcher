"use client";

import { useEffect, useState } from "react";
import { IrisGlyph } from "@/components/iris/iris-glyph";

export function SplashScreen({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [glyphState, setGlyphState] = useState<"wake" | "thinking">("wake");
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const wakeTimer = setTimeout(() => setGlyphState("thinking"), 1000);
    const minTimer = setTimeout(() => setMinElapsed(true), 1200);
    return () => {
      clearTimeout(wakeTimer);
      clearTimeout(minTimer);
    };
  }, []);

  useEffect(() => {
    if (minElapsed && ready) {
      onDone();
    }
  }, [minElapsed, ready, onDone]);

  return (
    <div className="relative flex h-full w-full flex-col items-center bg-bg">
      <div className="flex flex-col items-center" style={{ marginTop: "calc(42% - 60px)" }}>
        <IrisGlyph size={120} state={glyphState} surface="bg" ariaLabel="Iris is loading" />
        <p className="type-title mt-[20px] text-accent">Iris</p>
        <p className="type-small mt-1 text-text-muted">Understand your money.</p>
      </div>
    </div>
  );
}

