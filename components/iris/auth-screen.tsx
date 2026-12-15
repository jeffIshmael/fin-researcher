"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { SignInMethod } from "@/components/iris/privy-provider";
import { IconMail, IconWallet } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";

/** Making a wallet normally takes a couple of seconds. After this, offer a way forward. */
const STUCK_AFTER_MS = 10_000;

function Frame({ eye, title, body, children }: { eye: "idle" | "thinking"; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-bg px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(32px,env(safe-area-inset-top))]">
      <div className="flex flex-1 flex-col justify-center pb-8">
        <IrisGlyph size={128} state={eye} ariaLabel="Iris" />
        <h1 className="type-display mt-7 text-text">{title}</h1>
        <p className="type-body mt-2 text-text-muted">{body}</p>
      </div>
      {children}
    </div>
  );
}

const MAIN = "flex h-14 w-full items-center justify-center gap-3 rounded-full bg-accent type-body font-semibold text-on-accent";
const OTHER = "flex h-14 w-full items-center justify-center gap-3 rounded-full border border-border bg-surface type-body font-semibold text-text";

function SettingUp({ onCreateWallet, onSignOut }: { onCreateWallet: () => Promise<void>; onSignOut: () => Promise<void> }) {
  const [stuck, setStuck] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (stuck) return;
    const t = setTimeout(() => setStuck(true), STUCK_AFTER_MS);
    return () => clearTimeout(t);
  }, [stuck]);

  return (
    <Frame
      eye="thinking"
      title={stuck && !busy ? "This is taking longer than usual." : "Getting your wallet ready"}
      body={stuck && !busy ? "You're signed in, but your wallet isn't ready yet." : "This only takes a moment."}
    >
      {stuck && (
        <div className="space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              onCreateWallet()
                .catch(() => {})
                .finally(() => setBusy(false));
            }}
            className={`${MAIN} disabled:opacity-60`}
          >
            {busy ? "Making your wallet…" : "Try again"}
          </button>
          <button type="button" onClick={() => void onSignOut()} className="h-12 w-full type-small text-text-muted">
            Sign in another way
          </button>
        </div>
      )}
    </Frame>
  );
}

/** Sign-in for ordinary browsers. MiniPay users only land here if MiniPay did not share their wallet. */
export function AuthScreen({
  environment,
  configured,
  settingUp,
  onSignIn,
  onCreateWallet,
  onSignOut,
}: {
  environment: "checking" | "minipay" | "browser";
  configured: boolean;
  settingUp: boolean;
  onSignIn: (method?: SignInMethod) => void;
  onCreateWallet: () => Promise<void>;
  onSignOut: () => Promise<void>;
}) {
  if (settingUp) return <SettingUp onCreateWallet={onCreateWallet} onSignOut={onSignOut} />;

  if (environment === "minipay") {
    return (
      <Frame eye="idle" title="I can't see your wallet yet." body="MiniPay didn't share it with me. Try again, or close Iris and open it from MiniPay.">
        <button type="button" onClick={() => onSignIn()} className={MAIN}>
          Try again
        </button>
      </Frame>
    );
  }

  return (
    <Frame eye="idle" title="Let's look at your money." body="Connect the wallet you already use, and I'll start with what's in it.">
      {configured ? (
        <>
          <button type="button" onClick={() => onSignIn("wallet")} className={MAIN}>
            <IconWallet />
            Connect a wallet
          </button>
          <p className="py-4 text-center type-small text-text-muted">No wallet yet? I&apos;ll make you one.</p>
          <div className="space-y-2.5">
            <button type="button" onClick={() => onSignIn("google")} className={OTHER}>
              <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-text text-[14px] font-bold text-bg">
                G
              </span>
              Continue with Google
            </button>
            <button type="button" onClick={() => onSignIn("email")} className={OTHER}>
              <IconMail />
              Continue with email
            </button>
          </div>
        </>
      ) : (
        <p className="rounded-[16px] border border-border p-4 type-small text-text-muted">
          {process.env.NODE_ENV === "development"
            ? "Sign-in needs NEXT_PUBLIC_PRIVY_APP_ID in your .env file."
            : "Sign-in isn't available right now. Please try again later."}
        </p>
      )}
      <p className="mt-5 text-center type-caption text-text-muted">I only read public activity. I can never move your money.</p>
    </Frame>
  );
}
