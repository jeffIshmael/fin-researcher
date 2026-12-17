"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { IrisAuthContextValue } from "@/components/iris/privy-provider";
import { signInProblem, type SignInActions } from "@/lib/iris/sign-in";
import { IconMail, IconWallet } from "@/components/iris/icons";
import { IrisGlyph } from "@/components/iris/iris-glyph";

/** Making a wallet normally takes a couple of seconds. After this, offer a way forward. */
const STUCK_AFTER_MS = 10_000;

function Frame({ eye, title, body, children }: { eye: "idle" | "thinking"; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-bg px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))]">
      <div className="flex flex-1 flex-col justify-center pb-6">
        <IrisGlyph size="clamp(60px, 13dvh, 112px)" state={eye} ariaLabel="Iris" />
        <h1 className="iris-hello mt-4 text-balance text-text">{title}</h1>
        <p className="type-body mt-2 text-text-muted">{body}</p>
      </div>
      {children}
    </div>
  );
}

const MAIN = "flex h-14 shrink-0 w-full items-center justify-center gap-3 rounded-full bg-accent type-body font-semibold text-on-accent disabled:opacity-60";
const OTHER = "flex h-14 shrink-0 w-full items-center justify-center gap-3 rounded-full border border-border bg-surface type-body font-semibold text-text disabled:opacity-60";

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
      title={stuck && !busy ? "Taking a little longer than expected." : "Getting your wallet ready."}
      body={stuck && !busy ? "You're signed in, but your wallet isn't ready yet." : "Just a moment. I'm getting everything ready for you."}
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
            className={MAIN}
          >
            {busy ? "Making your wallet…" : "Try again"}
          </button>
          <button type="button" onClick={() => void onSignOut()} className="h-12 w-full type-small text-text-muted">
            Use another sign-in method
          </button>
        </div>
      )}
    </Frame>
  );
}

function Problem({ children }: { children: string | null }) {
  return (
    <p role="alert" className="type-small text-text empty:hidden">
      {children}
    </p>
  );
}

const CODE_LENGTH = 6;
const RESEND_AFTER_S = 30;

/** The code from the email. Checks itself as soon as the last digit is in. */
function EnterCode({ email, signIn, onBack }: { email: string; signIn: SignInActions; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(RESEND_AFTER_S);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait === 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // The field is off while a code is checked, which drops the keyboard. Bring it back after a wrong code.
  useEffect(() => {
    if (!busy) input.current?.focus();
  }, [busy]);

  async function change(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(next);
    setProblem(null);
    if (next.length < CODE_LENGTH) return;
    setBusy(true);
    try {
      // Stays busy on success: the next screen takes over.
      await signIn.confirmEmailCode(next);
    } catch (e) {
      setProblem(signInProblem(e, "code"));
      setCode("");
      setBusy(false);
    }
  }

  async function resend() {
    setWait(RESEND_AFTER_S);
    setProblem(null);
    setCode("");
    try {
      await signIn.sendEmailCode(email);
    } catch (e) {
      setProblem(signInProblem(e, "email"));
    }
  }

  return (
    <Frame eye={busy ? "thinking" : "idle"} title="Check your inbox." body={`I've sent a ${CODE_LENGTH}-digit code to ${email}.`}>
      <label className="relative block">
        <span className="sr-only">Code from the email</span>
        <span className="grid grid-cols-6 gap-2" aria-hidden>
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <span
              key={i}
              className={`flex h-14 items-center justify-center rounded-[14px] border bg-surface type-title tabular-nums text-text ${!busy && i === code.length ? "border-accent" : "border-border"}`}
            >
              {code[i]}
            </span>
          ))}
        </span>
        {/* One real field over the boxes, so phones can fill the code in from the message. */}
        <input
          ref={input}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          disabled={busy}
          onChange={(e) => void change(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0"
        />
      </label>
      <div className="mt-3 min-h-10">
        <Problem>{problem}</Problem>
        {busy && <p className="type-small text-text-muted">Checking your code…</p>}
      </div>
      <button type="button" disabled={wait > 0 || busy} onClick={() => void resend()} className="h-12 w-full type-body font-semibold text-accent disabled:text-text-muted">
        {wait > 0 ? `Didn't get it? Send a new code in ${wait}s` : "Didn't get it? Send a new code"}
      </button>
      <button type="button" disabled={busy} onClick={onBack} className="h-12 w-full type-small text-text-muted">
        Use another sign-in method
      </button>
    </Frame>
  );
}

function SignIn({ signIn, problem: googleProblem }: { signIn: SignInActions; problem: string | null }) {
  const [email, setEmail] = useState("");
  const [emailOpen, setEmailOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [problem, setProblem] = useState<string | null>(googleProblem);

  // Pressing Back from Google brings this page back exactly as it was left.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(null);
    };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  if (sentTo) return <EnterCode email={sentTo} signIn={signIn} onBack={() => setSentTo(null)} />;

  async function google() {
    setBusy("google");
    setProblem(null);
    try {
      // Stays busy on success, because the browser is already on its way to Google.
      await signIn.withGoogle();
    } catch (e) {
      setProblem(signInProblem(e, "google"));
      setBusy(null);
    }
  }

  async function submitEmail(e: FormEvent) {
    e.preventDefault();
    const to = email.trim();
    if (!to) return;
    setBusy("email");
    setProblem(null);
    try {
      await signIn.sendEmailCode(to);
      setSentTo(to);
    } catch (err) {
      setProblem(signInProblem(err, "email"));
    }
    setBusy(null);
  }

  return (
    <Frame eye="idle" title="Let's get you connected." body="Connect your wallet to start understanding your money.">
      <button type="button" disabled={busy !== null} onClick={signIn.withWallet} className={MAIN}>
        <IconWallet />
        Connect a wallet
      </button>
      <p className="flex items-center gap-3 py-3.5 type-small text-text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</p>
      <div className="space-y-2.5">
        <button type="button" disabled={busy !== null} onClick={() => void google()} className={OTHER}>
          <Image src="/images/google.svg" alt="" width={20} height={20} />
          {busy === "google" ? "Opening Google…" : "Continue with Google"}
        </button>
        {!emailOpen && (
          <button type="button" disabled={busy !== null} onClick={() => setEmailOpen(true)} className={OTHER}>
            <IconMail className="h-5 w-5" />
            Continue with email
          </button>
        )}
        {emailOpen && <form
          onSubmit={(e) => void submitEmail(e)}
          className="flex h-14 items-center gap-3 rounded-full border border-border bg-surface pl-5 pr-1.5 text-text-muted focus-within:border-accent"
        >
          <IconMail className="h-5 w-5 shrink-0" />
          <input
            type="email"
            name="email"
            required
            autoFocus
            autoComplete="email"
            enterKeyHint="send"
            aria-label="Email"
            placeholder="your@email.com"
            value={email}
            disabled={busy !== null}
            onChange={(e) => setEmail(e.target.value)}
            className="min-w-0 flex-1 bg-transparent type-body text-text outline-none placeholder:text-text-muted focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={busy !== null || !email.trim()}
            className="h-11 shrink-0 rounded-full px-4 type-body font-semibold text-accent disabled:text-text-muted"
          >
            {busy === "email" ? "Sending…" : "Submit"}
          </button>
        </form>}
        <Problem>{problem}</Problem>
      </div>
      <p className="mt-3 text-balance text-center type-small text-text-muted">New to crypto? Use Google or email, and I&apos;ll make you a wallet.</p>
      <p className="mt-3 text-balance text-center type-caption text-text-muted">I only read public wallet activity. I can never move your money.</p>
      <p className="mt-2 text-center type-caption text-text-muted">
        By continuing, you agree to our{" "}
        <a href="/terms" target="_blank" className="underline underline-offset-2">
          Terms
        </a>{" "}
        and{" "}
        <a href="/privacy" target="_blank" className="underline underline-offset-2">
          Privacy Policy
        </a>
        .
      </p>
    </Frame>
  );
}

/** Sign-in for ordinary browsers. MiniPay users only land here if MiniPay did not share their wallet. */
export function AuthScreen({
  environment,
  configured,
  settingUp,
  returning,
  problem,
  signIn,
  reconnect,
  createWallet,
  logout,
}: Pick<IrisAuthContextValue, "environment" | "configured" | "settingUp" | "returning" | "problem" | "signIn" | "reconnect" | "createWallet" | "logout">) {
  if (settingUp) return <SettingUp onCreateWallet={createWallet} onSignOut={logout} />;
  if (returning) return <Frame eye="thinking" title="Signing you in" body="Back from Google. This only takes a moment." />;

  if (environment === "minipay") {
    return (
      <Frame eye="idle" title="I can't see your wallet yet." body="MiniPay hasn't shared your wallet with me. Try again, or close Iris and open it again from MiniPay.">
        <button type="button" onClick={reconnect} className={MAIN}>
          Try again
        </button>
      </Frame>
    );
  }

  if (!configured) {
    return (
      <Frame eye="idle" title="Let's get you connected." body="Connect your wallet to start understanding your money.">
        <p className="rounded-[16px] border border-border p-4 type-small text-text-muted">
          {process.env.NODE_ENV === "development"
            ? "Sign-in needs NEXT_PUBLIC_PRIVY_APP_ID in your .env file."
            : "Sign-in isn't available right now. Please try again later."}
        </p>
      </Frame>
    );
  }

  return <SignIn key={problem} signIn={signIn} problem={problem} />;
}
