"use client";

import Image from "next/image";
import { useEffect, type ReactNode } from "react";
import type { SectionId } from "@/lib/iris/types";
import { formatMoney, isWrappedWindowOpen } from "@/lib/iris/adapter";
import { CONTACT_URL } from "@/lib/iris/links";
import { isMiniPay } from "@/lib/iris/minipay";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import { WalletPill } from "@/components/iris/wallet-pill";
import {
  IconActivity,
  IconCoins,
  IconDocument,
  IconEye,
  IconFlow,
  IconHistory,
  IconInfo,
  IconLogOut,
  IconNewChat,
  IconSettings,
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
      { label: "Past chats", id: "past-chats", icon: <IconHistory /> },
      { label: "Settings", id: "settings", icon: <IconSettings /> },
      { label: "How Iris works", id: "how-iris-knows", icon: <IconInfo /> },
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
  onLogOut,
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
  /** Browsers only. In MiniPay the wallet belongs to the app, so there is nothing to log out of. */
  onLogOut?: () => void;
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

  // MiniPay has no tabs to open.
  const tab = isMiniPay() ? undefined : "_blank";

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

          <div className="rounded-[20px] bg-surface px-4 pb-4 pt-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="type-headline text-text">AI balance</h2>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddFunds();
                }}
                className="h-10 shrink-0 rounded-full bg-accent px-4 type-small font-semibold text-on-accent"
              >
                Add funds
              </button>
            </div>
            {/* On a row of its own, so a larger balance is never cut off. */}
            <p className="mt-2.5 text-[34px] font-bold leading-[38px] tracking-tight tabular-nums text-text">
              {balanceUsd === null ? "–" : formatMoney(balanceUsd, "USD", hideAmounts)}
            </p>
            {/* One sentence to a line, also on the narrowest phones. */}
            <p className="mt-2 whitespace-nowrap text-[clamp(10px,3vw,11.5px)] leading-4 text-text-muted">
              Every answer from Iris uses up this balance.
              <br />
              It&apos;s separate from your actual wallet balance.
            </p>
          </div>

          <nav className="mt-4">
            <ul>{row("New chat", <MenuIcon><IconNewChat /></MenuIcon>, onNewChat)}</ul>
            {isWrappedWindowOpen() && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectSection("wrapped");
                }}
                className="iris-wrapped-card mt-2 flex w-full items-center gap-3 rounded-[18px] px-2.5 py-2 text-left text-white"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#101010]">
                  <IrisGlyph size={30} state="happy" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[16px] font-bold leading-6">2026 Wrapped</span>
                  <span className="block type-caption text-[#D6C2F5]">See your year in money</span>
                </span>
              </button>
            )}
            {GROUPS.map((g) => (
              <section key={g.title} aria-label={g.title} className="mt-4">
                <h2 className="type-small mb-1 text-text-muted">{g.title}</h2>
                <ul>
                  {g.items.map((o) => row(o.label, <MenuIcon tint={o.tint}>{o.icon}</MenuIcon>, () => onSelectSection(o.id)))}
                  {g.title === "More" && (
                    <li>
                      <a href={CONTACT_URL} target={tab} rel="noopener noreferrer" className="flex min-h-12 w-full items-center gap-3.5 type-body text-text">
                        <MenuIcon>
                          <Image src="/images/telegram.svg" alt="" width={24} height={24} unoptimized className="rounded-full bg-white" />
                        </MenuIcon>
                        Support
                        <span className="sr-only"> on Telegram</span>
                      </a>
                    </li>
                  )}
                  {g.title === "More" && onLogOut && row("Log out", <MenuIcon><IconLogOut /></MenuIcon>, onLogOut)}
                </ul>
              </section>
            ))}
          </nav>

          <p className="mt-5 flex justify-center gap-6 type-small text-text-muted">
            {(["terms", "privacy"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectSection(id);
                }}
                className="min-h-11 px-1"
              >
                {id === "terms" ? "Terms" : "Privacy"}
              </button>
            ))}
          </p>
          <p className="pb-[max(8px,env(safe-area-inset-bottom))] text-center type-small text-text-muted">
            Powered by{" "}
            <a
              href="https://www.onfra.xyz"
              target={tab}
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-semibold text-text"
            >
              OnFRA
            </a>
          </p>
        </div>
      </aside>
    </div>
  );
}
