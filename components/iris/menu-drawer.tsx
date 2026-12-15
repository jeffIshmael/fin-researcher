"use client";

import { useEffect, type ReactNode } from "react";
import type { SectionId } from "@/lib/iris/types";
import { formatMoney } from "@/lib/iris/adapter";
import { WalletPill } from "@/components/iris/wallet-pill";
import { IconHistory, IconInfo, IconNewChat, IconSettings, IconSparkle } from "@/components/iris/icons";

const OPEN: { label: string; id: SectionId; icon: ReactNode }[] = [
  { label: "2026 Wrapped", id: "wrapped", icon: <IconSparkle /> },
  { label: "Past chats", id: "past-chats", icon: <IconHistory /> },
  { label: "Settings", id: "settings", icon: <IconSettings /> },
  { label: "How Iris knows", id: "how-iris-knows", icon: <IconInfo /> },
];

function MenuIcon({ children }: { children: ReactNode }) {
  return <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-surface text-accent">{children}</span>;
}

export function MenuDrawer({
  open,
  balanceUsd,
  hideAmounts,
  walletAddress,
  displayName,
  onClose,
  onSelectSection,
  onNewChat,
  onAddFunds,
}: {
  open: boolean;
  balanceUsd: number;
  hideAmounts: boolean;
  walletAddress: string;
  displayName: string;
  onClose: () => void;
  onSelectSection: (id: SectionId) => void;
  onNewChat: () => void;
  onAddFunds: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const row = (label: string, icon: ReactNode, act: () => void) => (
    <li key={label}>
      <button
        type="button"
        onClick={() => {
          onClose();
          act();
        }}
        className="flex min-h-12 w-full items-center gap-3.5 text-left type-body text-text"
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </button>
    </li>
  );

  return (
    <div className="absolute inset-0 z-40 flex" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="iris-block-enter absolute inset-0 bg-black/60" onClick={onClose} aria-hidden />
      <aside className="iris-drawer-in relative z-10 flex h-full w-[min(84%,320px)] flex-col overflow-y-auto bg-bg px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))]">
        <WalletPill address={walletAddress} displayName={displayName} />

        <div className="mt-5 rounded-[20px] bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-small text-text-muted">AI balance</p>
              <p className="type-title tabular-nums text-text">{formatMoney(balanceUsd, "USD", hideAmounts)}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddFunds();
              }}
              className="h-11 rounded-full bg-accent px-4 type-small font-semibold text-on-accent"
            >
              Add funds
            </button>
          </div>
          <p className="mt-2 type-small text-text-muted">Pays for my answers. It&apos;s separate from your wallet.</p>
        </div>

        <nav className="mt-5">
          <ul className="space-y-1">
            {row("New chat", <MenuIcon><IconNewChat /></MenuIcon>, onNewChat)}
            {OPEN.map((o) => row(o.label, <MenuIcon>{o.icon}</MenuIcon>, () => onSelectSection(o.id)))}
          </ul>
        </nav>
      </aside>
    </div>
  );
}
