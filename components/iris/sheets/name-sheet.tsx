"use client";

import { useState } from "react";
import { aliasFor } from "@/lib/iris/alias";
import { BottomSheet } from "@/components/iris/sheets/bottom-sheet";

const SUGGESTIONS = ["Mama", "Rent", "Work", "Friend", "Shop"];

function NameSheetForm({
  address,
  initialLabel,
  onClose,
  onSave,
}: {
  address: string;
  initialLabel?: string;
  onClose: () => void;
  onSave: (address: string, label: string) => void;
}) {
  const [value, setValue] = useState(initialLabel ?? "");

  return (
    <>
      <h2 className="type-headline">Who is this?</h2>
      <p className="type-small mt-1 text-text-muted">
        They show as {aliasFor(address)} for now. The name you give them stays on this phone.
      </p>

      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Enter a name"
        maxLength={32}
        autoFocus
        className="type-body mt-4 h-12 w-full rounded-[12px] border border-border bg-bg px-3.5 text-text placeholder:text-text-muted outline-none focus:border-accent"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setValue(s)}
            className={`h-9 rounded-full border px-3.5 type-small ${
              value === s ? "border-accent bg-bg text-accent" : "border-border text-text"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-[52px] flex-1 rounded-full border border-border bg-bg type-small text-text"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onSave(address, value);
            onClose();
          }}
          className="h-[52px] flex-[2] rounded-full bg-accent type-body font-semibold text-on-accent"
        >
          Save
        </button>
      </div>
    </>
  );
}

export function NameSheet({
  address,
  initialLabel,
  onClose,
  onSave,
}: {
  address: string | null;
  initialLabel?: string;
  onClose: () => void;
  onSave: (address: string, label: string) => void;
}) {
  if (!address) return null;

  return (
    <BottomSheet open={Boolean(address)} onClose={onClose} title="Who is this?">
      <NameSheetForm
        key={address}
        address={address}
        initialLabel={initialLabel}
        onClose={onClose}
        onSave={onSave}
      />
    </BottomSheet>
  );
}
