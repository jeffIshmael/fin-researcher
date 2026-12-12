"use client";

import { IconBack } from "@/components/iris/icons";

export function SectionHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-border bg-bg px-2 pb-1.5 pt-[max(6px,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="flex h-11 w-11 items-center justify-center rounded-full text-text"
      >
        <IconBack />
      </button>
      <h1 className="type-headline truncate text-text">{title}</h1>
    </header>
  );
}

