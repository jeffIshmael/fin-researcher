"use client";

import { useEffect } from "react";
import type { SectionId } from "@/lib/iris/types";
import { formatMoney, isWrappedWindowOpen } from "@/lib/iris/adapter";
import { estimateQuestionsLeft, WELCOME_BALANCE_USD } from "@/lib/iris/balance";
import { IrisGlyph } from "@/components/iris/iris-glyph";
import {
  IconActivity,
  IconCalendar,
  IconChart,
  IconChat,
  IconDocument,
  IconInfo,
  IconSettings,
  IconShield,
  IconSparkle,
  IconUsers,
} from "@/components/iris/icons";

export function MenuDrawer({
  open,
  activeSection,
  balanceUsd,
  currency,
  hideAmounts,
  onClose,
  onSelectSection,
  onAddFunds,
}: {
  open: boolean;
  activeSection: SectionId | null;
  balanceUsd: number;
  currency: string;
  hideAmounts: boolean;
  onClose: () => void;
  onSelectSection: (id: SectionId) => void;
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

  const showNewWrapped = typeof window !== "undefined" && isWrappedWindowOpen();
  const questions = estimateQuestionsLeft(balanceUsd);
  const progressPct = Math.max(4, Math.min(100, Math.round((balanceUsd / Math.max(WELCOME_BALANCE_USD, 1)) * 100)));

  const understandItems: {
    id: SectionId;
    label: string;
    icon: React.ReactNode;
    iconBg: string;
    badge?: string;
  }[] = [
    { id: "snapshot", label: "Analytics", icon: <IconChart />, iconBg: "bg-[#2563EB] text-white" },
    { id: "people", label: "People", icon: <IconUsers />, iconBg: "bg-[#F59E0B] text-[#101010]" },
    { id: "activity", label: "Activity", icon: <IconActivity />, iconBg: "bg-[#06B6D4] text-[#101010]" },
    { id: "my-month", label: "My month", icon: <IconCalendar />, iconBg: "bg-[#8B5CF6] text-white" },
    {
      id: "wrapped",
      label: "2026 Wrapped",
      icon: <IconSparkle />,
      iconBg: "bg-[#EC4899] text-white",
      badge: showNewWrapped ? "New" : undefined,
    },
  ];

  const protectItems: { id: SectionId; label: string; icon: React.ReactNode; iconBg: string }[] = [
    { id: "safety", label: "Safety", icon: <IconShield />, iconBg: "bg-[#10B981] text-[#101010]" },
    { id: "statements", label: "Statements", icon: <IconDocument />, iconBg: "bg-[#EAB308] text-[#101010]" },
  ];

  const otherItems: { id: SectionId; label: string; icon: React.ReactNode; iconBg: string }[] = [
    { id: "past-chats", label: "Past chats", icon: <IconChat />, iconBg: "bg-[#6366F1] text-white" },
    { id: "settings", label: "Settings", icon: <IconSettings />, iconBg: "bg-[#64748B] text-white" },
    { id: "how-iris-knows", label: "How Iris knows", icon: <IconInfo />, iconBg: "bg-[#A855F7] text-white" },
  ];

  function renderRow(item: {
    id: SectionId;
    label: string;
    icon: React.ReactNode;
    iconBg: string;
    badge?: string;
  }) {
    const active = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onClose();
          onSelectSection(item.id);
        }}
        className={`flex h-12 w-full items-center gap-3 rounded-[12px] px-2.5 text-left type-body ${
          active ? "bg-bg font-medium text-text" : "text-text"
        }`}
      >
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${item.iconBg}`}>
          {item.icon}
        </span>
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.badge && (
          <span className="rounded-full bg-accent px-2 py-0.5 type-caption text-on-accent">{item.badge}</span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 bg-bg/60" onClick={onClose} aria-hidden />
      <aside className="iris-drawer-in relative z-10 flex h-full w-[min(86vw,320px)] flex-col overflow-y-auto border-r border-border bg-surface px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5 px-1 py-2">
          <IrisGlyph size={24} state="static" surface="surface" />
          <span className="type-headline text-text">Iris</span>
        </div>

        <div className="mt-3 rounded-[20px] border border-border bg-bg p-4">
          <p className="type-caption text-text-muted">AI balance</p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <p className="type-title tabular-nums text-text" aria-label={hideAmounts ? "amount hidden" : undefined}>
              {formatMoney(balanceUsd, currency, hideAmounts)}
            </p>
            <p className="type-caption text-text-muted">about {questions} questions</p>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-accent" style={{ width: `${progressPct}%` }} />
          </div>
          <p className="type-caption mt-2.5 text-text-muted">
            Used when Iris answers your questions.
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddFunds();
            }}
            className="mt-3 h-11 w-full rounded-[16px] border border-border bg-surface type-small text-text"
          >
            Add funds
          </button>
        </div>

        <nav className="mt-5 space-y-5">
          <div>
            <p className="type-small mb-1.5 px-2.5 text-text-muted">Understand</p>
            <div className="space-y-1">{understandItems.map(renderRow)}</div>
          </div>

          <div>
            <p className="type-small mb-1.5 px-2.5 text-text-muted">Protect and share</p>
            <div className="space-y-1">{protectItems.map(renderRow)}</div>
          </div>

          <div className="border-t border-border pt-3">
            <div className="space-y-1">{otherItems.map(renderRow)}</div>
          </div>
        </nav>
      </aside>
    </div>
  );
}
