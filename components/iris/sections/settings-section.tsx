"use client";

import { useState } from "react";
import { DeleteDataSheet } from "@/components/iris/sheets/delete-data-sheet";
import { SectionHeader } from "@/components/iris/sections/section-header";

function Switch({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex min-h-14 items-center justify-between">
      <span className="type-body text-text">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onToggle}
        className={`h-8 w-14 rounded-full border p-[3px] transition-colors ${on ? "border-accent bg-accent" : "border-border bg-bg"}`}
      >
        <span
          className={`block h-6 w-6 rounded-full transition-transform ${on ? "translate-x-6 bg-on-accent" : "translate-x-0 bg-text-muted"}`}
        />
      </button>
    </div>
  );
}

export function SettingsSection({
  theme,
  hideAmounts,
  onToggleTheme,
  onToggleHideAmounts,
  onDeleteData,
  onSignOut,
  onBack,
}: {
  theme: "dark" | "light";
  hideAmounts: boolean;
  onToggleTheme: () => void;
  onToggleHideAmounts: () => void;
  onDeleteData: () => void;
  onSignOut?: () => void;
  onBack: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const row = "flex min-h-14 w-full items-center text-left type-body";

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Settings" onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-3">
        <div className="divide-y divide-border border-y border-border">
          <Switch label="Hide amounts" on={hideAmounts} onToggle={onToggleHideAmounts} />
          <Switch label="Light mode" on={theme === "light"} onToggle={onToggleTheme} />
          {onSignOut && (
            <button type="button" onClick={onSignOut} className={`${row} text-text`}>
              Sign out
            </button>
          )}
          <button type="button" onClick={() => setConfirmDelete(true)} className={`${row} text-danger`}>
            Delete my names and chats
          </button>
        </div>

        <p className="mt-6 type-small text-text-muted">
          Iris is made by the OnFRA team. It isn&apos;t run by Opera or MiniPay. Amounts are shown in US dollars.
        </p>
      </div>

      <DeleteDataSheet open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={onDeleteData} />
    </div>
  );
}
