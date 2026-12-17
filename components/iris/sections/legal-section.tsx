"use client";

import { LegalText, legalTitle } from "@/components/iris/legal";
import { SectionHeader } from "@/components/iris/sections/section-header";

export function LegalSection({ id, onBack }: { id: "terms" | "privacy"; onBack: () => void }) {
  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title={legalTitle(id)} onBack={onBack} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(32px,env(safe-area-inset-bottom))] pt-4">
        <LegalText id={id} />
      </div>
    </div>
  );
}
