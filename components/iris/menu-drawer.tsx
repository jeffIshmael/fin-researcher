"use client";

import { useEffect, type ReactNode } from "react";
import type { SectionId } from "@/lib/iris/types";
import { formatMoney } from "@/lib/iris/adapter";
import { WalletPill } from "@/components/iris/wallet-pill";
import {
  IconActivity,
  IconCoins,
  IconDocument,
  IconExternal,
  IconEye,
  IconFlow,
  IconHistory,
  IconInfo,
  IconNewChat,
  IconSettings,
  IconSparkle,
  IconUsers,
} from "@/components/iris/icons";

interface MenuItem {
  label: string;
  id: SectionId;
  icon: ReactNode;
  /** Pages about the person's money get a colour; the rest stay quiet. */
  tint?: string;
}

const GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "Explore",
    items: [
      { label: "Your Iris", id: "my-iris", icon: <IconEye />, tint: "var(--tint-statements)" },
      { label: "Money Flow", id: "money-flow", icon: <IconFlow />, tint: "var(--tint-flow)" },
      { label: "People", id: "people", icon: <IconUsers />, tint: "var(--tint-people)" },
      { label: "Tokens", id: "tokens", icon: <IconCoins />, tint: "var(--tint-fees)" },
    ],
  },
  {
    title: "Records",
    items: [
      { label: "Transactions", id: "transactions", icon: <IconActivity />, tint: "var(--tint-recurring)" },
      { label: "Statements", id: "statements", icon: <IconDocument />, tint: "var(--tint-spending)" },
    ],
  },
  {
    title: "More",
    items: [
      { label: "2026 Wrapped", id: "wrapped", icon: <IconSparkle /> },
      { label: "Past chats", id: "past-chats", icon: <IconHistory /> },
      { label: "Settings", id: "settings", icon: <IconSettings /> },
      { label: "How Iris knows", id: "how-iris-knows", icon: <IconInfo /> },
    ],
  },
];

function MenuIcon({ tint, children }: { tint?: string; children: ReactNode }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${tint ? "text-[#101010]" : "bg-surface text-accent"}`}
      style={tint ? { background: tint } : undefined}
    >
      {children}
    </span>
  );
}

export function MenuDrawer({
  open,
  balanceUsd,
  hideAmounts,
  walletAddress,
  onCopyAddress,
  onClose,
  onSelectSection,
  onNewChat,
  onAddFunds,
}: {
  open: boolean;
  /** Null while it is unknown, or while questions are free. */
  balanceUsd: number | null;
  hideAmounts: boolean;
  walletAddress: string;
  /** Browsers only. Without it the wallet is not shown at all. */
  onCopyAddress?: () => void;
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
      <aside className="iris-drawer-in relative z-10 flex h-full w-[min(84%,320px)] flex-col bg-bg">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-[max(20px,env(safe-area-inset-top))]">
        {onCopyAddress && (
          <div className="mb-4">
            <WalletPill address={walletAddress} onCopy={onCopyAddress} />
          </div>
        )}

        <div className="rounded-[20px] bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-small text-text-muted">AI balance</p>
              <p className="type-title tabular-nums text-text">{balanceUsd === null ? "–" : formatMoney(balanceUsd, "USD", hideAmounts)}</p>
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

          <nav className="mt-4">
            <ul>{row("New chat", <MenuIcon><IconNewChat /></MenuIcon>, onNewChat)}</ul>
            {GROUPS.map((g) => (
              <section key={g.title} aria-label={g.title} className="mt-4">
                <h2 className="type-small mb-1 text-text-muted">{g.title}</h2>
                <ul>{g.items.map((o) => row(o.label, <MenuIcon tint={o.tint}>{o.icon}</MenuIcon>, () => onSelectSection(o.id)))}</ul>
              </section>
            ))}
          </nav>
        </div>

        <p className="shrink-0 border-t border-border px-5 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 type-small text-text-muted">
          Powered by{" "}
          <a
            href="https://onfra.xyz"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="OnFRA, opens in a new tab"
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-text underline decoration-accent decoration-2 underline-offset-4"
          >
            OnFRA
            <IconExternal className="h-3.5 w-3.5 text-accent" />
          </a>
        </p>
      </aside>
    </div>
  );
}
