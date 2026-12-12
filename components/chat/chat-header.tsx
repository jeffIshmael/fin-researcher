"use client";

import { IconEye, IconMenu, IconMoon, IconSun } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";

export function ChatHeader({
  hideAmounts,
  theme,
  onToggleHideAmounts,
  onToggleTheme,
  onOpenMenu,
}: {
  hideAmounts: boolean;
  theme: "dark" | "light";
  onToggleHideAmounts: () => void;
  onToggleTheme: () => void;
  onOpenMenu: () => void;
}) {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-border bg-bg px-2 pb-1.5 pt-[max(6px,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        className="flex h-11 w-11 items-center justify-center rounded-full text-text"
      >
        <IconMenu />
      </button>

      <div className="flex items-center gap-2">
        <IrisGlyph size={22} state="static" surface="bg" />
        <h1 className="type-headline text-text">Iris</h1>
      </div>

      <div className="flex items-center">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-11 w-11 items-center justify-center rounded-full text-text-muted"
        >
          {theme === "dark" ? <IconSun /> : <IconMoon />}
        </button>
        <button
          type="button"
          onClick={onToggleHideAmounts}
          aria-label={hideAmounts ? "Show amounts" : "Hide amounts"}
          aria-pressed={hideAmounts}
          className={`flex h-11 w-11 items-center justify-center rounded-full ${
            hideAmounts ? "text-accent" : "text-text-muted"
          }`}
        >
          <IconEye crossed={hideAmounts} />
        </button>
      </div>
    </header>
  );
}
