"use client";

import { useState } from "react";
import { DeleteDataSheet } from "@/components/iris/sheets/delete-data-sheet";
import { SectionHeader } from "@/components/iris/sections/section-header";

const CURRENCIES = ["USD", "EUR", "GBP"];
const LANGUAGES = [{ code: "en", label: "English" }];

export function SettingsSection({
  language,
  currency,
  hideAmounts,
  onChangeLanguage,
  onChangeCurrency,
  onToggleHideAmounts,
  onDeleteData,
  onBack,
}: {
  language: string;
  currency: string;
  hideAmounts: boolean;
  onChangeLanguage: (lang: string) => void;
  onChangeCurrency: (cur: string) => void;
  onToggleHideAmounts: () => void;
  onDeleteData: () => void;
  onBack: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Settings" onBack={onBack} />
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="space-y-4 rounded-[20px] border border-border bg-surface p-4">
          <div>
            <p className="type-small text-text-muted">Language</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onChangeLanguage(l.code)}
                  className={`h-9 rounded-full border px-3.5 type-small ${
                    language === l.code ? "border-accent bg-bg text-accent" : "border-border text-text"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            {/* TODO(backend): Support display currency conversion beyond USD. */}
            <p className="type-small text-text-muted">Display currency</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangeCurrency(c)}
                  className={`h-9 rounded-full border px-3.5 type-small ${
                    currency === c ? "border-accent bg-bg text-accent" : "border-border text-text"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="type-body text-text">Hide amounts</span>
            <button
              type="button"
              role="switch"
              aria-checked={hideAmounts}
              onClick={onToggleHideAmounts}
              className={`h-8 w-14 rounded-full p-1 transition-colors ${
                hideAmounts ? "bg-accent" : "bg-bg border border-border"
              }`}
            >
              <span
                className={`block h-6 w-6 rounded-full transition-transform ${
                  hideAmounts ? "translate-x-6 bg-on-accent" : "translate-x-0 bg-text-muted"
                }`}
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="h-[52px] w-full rounded-[16px] border border-danger bg-surface px-4 text-left type-body font-semibold text-danger"
        >
          Delete my data
        </button>

        <div className="rounded-[20px] border border-border bg-surface p-4 type-small text-text-muted">
          <p className="text-text">About Iris</p>
          <p className="mt-1">Version 1.0.0</p>
          <p className="mt-2">Privacy and Terms are available in your wallet settings.</p>
        </div>
      </div>

      <DeleteDataSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={onDeleteData}
      />
    </div>
  );
}

