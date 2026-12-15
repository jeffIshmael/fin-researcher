"use client";

import { useEffect, useState } from "react";
import { IrisGlyph } from "@/components/iris/iris-glyph";

export function SplashScreen({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAwake(true), 900);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (awake && ready) onDone();
  }, [awake, ready, onDone]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-bg pb-[12vh]">
      <IrisGlyph size={132} state={awake ? "thinking" : "wake"} ariaLabel="Iris is opening" />
    </div>
  );
}
