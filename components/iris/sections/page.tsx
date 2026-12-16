"use client";

import type { ReactNode } from "react";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { IconSparkle } from "@/components/iris/icons";
import { SectionHeader } from "@/components/iris/sections/section-header";
import { useActivity, type Activity } from "@/lib/iris/use-activity";

/** What every menu page is given. */
export interface PageProps {
  walletAddress: string;
  labels: Record<string, string>;
  hideAmounts: boolean;
  onAsk: (question: string) => void;
  onNamePerson: (address: string) => void;
  /** Opens Transactions, searching for one wallet. */
  onSeeTransactions: (address: string) => void;
  onToast: (msg: string) => void;
  onBack: () => void;
}

function Message({ eye, title, body, children }: { eye: "idle" | "thinking"; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col justify-center px-6 pb-16">
      <IrisGlyph size={112} state={eye} ariaLabel="Iris" />
      <h2 className="type-title mt-6 text-balance text-text">{title}</h2>
      <p className="type-body mt-2 text-text-muted">{body}</p>
      {children}
    </div>
  );
}

/** A menu page that needs the wallet's activity. Handles waiting, trouble and empty wallets in one place. */
export function Page({
  title,
  walletAddress,
  onBack,
  children,
}: {
  title: string;
  walletAddress: string;
  onBack: () => void;
  children: (activity: Activity) => ReactNode;
}) {
  const { data, failed, retry } = useActivity(walletAddress);
  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title={title} onBack={onBack} />
      {data && data.ledger.payments.length > 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-4">
          {children(data)}
          {!data.ledger.complete && (
            <p className="type-small mt-6 text-text-muted">This wallet is very busy, so only its most recent activity is included.</p>
          )}
        </div>
      ) : data ? (
        <Message eye="idle" title="Nothing here yet." body="I couldn't find any activity in the last year. Once money moves, this page fills up." />
      ) : failed ? (
        <Message eye="idle" title="I couldn't read your activity just now." body="Your money is fine. Try again in a moment.">
          <button type="button" onClick={retry} className="mt-6 h-14 rounded-full bg-accent type-body font-semibold text-on-accent">
            Try again
          </button>
        </Message>
      ) : (
        <Message eye="thinking" title="Going through your year" body="This can take a few seconds the first time." />
      )}
    </div>
  );
}

/** Takes the question into the chat, where Iris answers it. */
export function AskIris({ label, question, onAsk }: { label: string; question: string; onAsk: (question: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onAsk(question)}
      className="mt-6 flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full border border-accent px-5 py-3 type-body font-semibold text-accent"
    >
      <IconSparkle />
      {label}
    </button>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="type-headline mb-3 mt-8 text-text">{children}</h2>;
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`h-11 shrink-0 rounded-full px-4 type-small ${on ? "bg-accent font-semibold text-on-accent" : "bg-surface text-text"}`}
    >
      {children}
    </button>
  );
}
