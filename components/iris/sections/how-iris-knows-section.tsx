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
            Iris reads public blockchain activity for your wallet. Nothing private is ever accessed.
          </p>
        </div>

        <div className="rounded-[20px] border border-border bg-surface p-4">
          <h2 className="type-headline text-text">What Iris can and can&apos;t do</h2>
          <p className="type-body mt-2 text-text-muted">
            I can look, but I can never move your money. Iris explains your activity and flags risks, and never gives
            investment advice.
          </p>
        </div>

        <div className="rounded-[20px] border border-border bg-surface p-4">
          <h2 className="type-headline text-text">What the labels mean</h2>
          <dl className="mt-3 space-y-2.5 type-small">
            <div>
              <dt className="text-text">From the blockchain</dt>
              <dd className="text-text-muted">Observed directly from public transaction records.</dd>
            </div>
            <div>
              <dt className="text-text">Calculated</dt>
              <dd className="text-text-muted">Totals and comparisons added up from those records.</dd>
            </div>
            <div>
              <dt className="text-text">Iris&apos;s label</dt>
              <dd className="text-text-muted">Categories or service names matched by Iris.</dd>
            </div>
            <div>
              <dt className="text-text">Iris&apos;s take</dt>
              <dd className="text-text-muted">Plain-word summaries written to help you read the numbers.</dd>
            </div>
          </dl>
          <p className="type-small mt-4 border-t border-border pt-3 text-text-muted">
            Your saved names and past chats are stored on this device. You can delete them anytime in Settings.
          </p>
        </div>
      </div>
    </div>
  );
}

