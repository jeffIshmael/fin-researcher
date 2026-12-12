"use client";

import { BottomSheet } from "@/components/iris/sheets/bottom-sheet";

export function DeleteDataSheet({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Delete my data">
      <h2 className="type-headline">Delete my data</h2>
      <p className="type-body mt-2 text-text-muted">
        This removes your saved names and chat history from Iris. Your wallet and balance aren&apos;t affected.
      </p>
      <div className="mt-5 flex gap-2">
        <button
          onClick={onClose}
          className="h-[52px] flex-1 rounded-[16px] border border-border bg-bg type-small text-text"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="h-[52px] flex-1 rounded-[16px] bg-danger type-body font-semibold text-on-accent"
        >
          Delete
        </button>
      </div>
    </BottomSheet>
  );
}

