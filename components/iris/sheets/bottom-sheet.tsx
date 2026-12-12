"use client";

import { useEffect, type ReactNode } from "react";

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="absolute inset-0 bg-bg/60"
        onClick={onClose}
        aria-hidden
      />
      <div className="iris-sheet-in relative z-10 w-full max-w-[430px] rounded-t-[28px] border-t border-border bg-surface px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 text-text">
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-border" aria-hidden />
        {children}
      </div>
    </div>
  );
}

