"use client";

import { SectionHeader } from "@/components/iris/sections/section-header";

export function HowIrisKnowsSection({ onBack }: { onBack: () => void }) {
  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="How Iris works" onBack={onBack} />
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
          <h2 className="type-headline text-text">What is kept</h2>
          <p className="type-body mt-2 text-text-muted">
            The names you give people stay on this phone. Your questions and my answers are saved with your wallet, so you can
            find them again. If you signed in with an email, that is saved too. Your questions are sent to an AI service so I
            can answer them. You can delete your names and chats in Settings.
          </p>
        </div>
      </div>
    </div>
  );
}

