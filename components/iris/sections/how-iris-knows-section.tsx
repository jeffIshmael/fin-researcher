"use client";

import { SectionHeader } from "@/components/iris/sections/section-header";

export function HowIrisKnowsSection({ onBack }: { onBack: () => void }) {
  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="How Iris knows" onBack={onBack} />
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="rounded-[20px] border border-border bg-surface p-4">
          <h2 className="type-headline text-text">Where the data comes from</h2>
          <p className="type-body mt-2 text-text-muted">
            I read the public activity of your wallet on Celo. I don&apos;t see your contacts, messages or PIN.
          </p>
        </div>

        <div className="rounded-[20px] border border-border bg-surface p-4">
          <h2 className="type-headline text-text">What Iris can and can&apos;t do</h2>
          <p className="type-body mt-2 text-text-muted">
            I can look, but I can never move your money. I explain your activity. I don&apos;t give investment advice.
          </p>
        </div>

        <div className="rounded-[20px] border border-border bg-surface p-4">
          <h2 className="type-headline text-text">How sure I am</h2>
          <p className="type-body mt-2 text-text-muted">
            The amounts come from public records and are added up by code, not guessed. The blockchain shows who and how
            much, but not why, so I won&apos;t pretend to know what a payment was for.
          </p>
        </div>

        <div className="rounded-[20px] border border-border bg-surface p-4">
          <h2 className="type-headline text-text">What stays on this phone</h2>
          <p className="type-body mt-2 text-text-muted">
            The names you give people and your past chats are stored here. You can delete them in Settings. Your questions
            are sent to an AI service so I can answer them.
          </p>
        </div>
      </div>
    </div>
  );
}

