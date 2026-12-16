"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { IconCheck, IconChevronDown } from "@/components/iris/icons";
import { CHAINS, type Chain } from "@/lib/iris/chains";

/** Shows which network Iris is reading, and switches it. */
export function NetworkPicker({ chain, onChange }: { chain: Chain; onChange: (chain: Chain) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Network: ${chain.name}`}
        onClick={() => setOpen(!open)}
        className="flex h-11 items-center gap-1 px-2 text-text-muted"
      >
        <Image src={chain.logo} alt="" width={26} height={26} className="rounded-full" />
        <IconChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="iris-block-enter absolute right-0 top-full z-20 w-60 rounded-[20px] border border-border bg-surface p-2">
          {CHAINS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === chain.id}
              onClick={() => {
                onChange(c);
                setOpen(false);
              }}
              className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 type-body text-text"
            >
              <Image src={c.logo} alt="" width={24} height={24} className="rounded-full" />
              <span className="flex-1 text-left">{c.name}</span>
              {c.id === chain.id && <IconCheck className="h-5 w-5 text-accent" />}
            </button>
          ))}
          {CHAINS.length === 1 && <p className="px-3 pb-2 pt-1 type-small text-text-muted">More networks are coming.</p>}
        </div>
      )}
    </div>
  );
}
