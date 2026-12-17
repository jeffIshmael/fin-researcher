"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { detectMiniPay, getInjectedWallet, getMiniPayAddress } from "@/lib/iris/minipay";
import type { WalletProvider } from "@/lib/iris/pay";
import { setApp } from "@/lib/iris/session";
import type { SignInActions } from "@/lib/iris/sign-in";

export interface IrisAuthContextValue {
  /** "minipay": connected by MiniPay itself. "browser": signs in with Privy. */
  environment: "checking" | "minipay" | "browser";
  configured: boolean;
  ready: boolean;
  authenticated: boolean;
  /** Signed in, but the new wallet is still being made. */
  settingUp: boolean;
  walletAddress: string;
  /** Back from Google, and the sign-in is being finished. */
  returning: boolean;
  /** Why the trip to Google did not work, in words. */
  problem: string | null;
  signIn: SignInActions;
  /** The person's wallet, to approve a payment in. */
  getProvider: () => Promise<WalletProvider | null>;
  /** Asks MiniPay for the wallet again. */
  reconnect: () => void;
  /** Makes the wallet by hand, for when Privy signed someone in but did not finish making it. */
  createWallet: () => Promise<void>;
  logout: () => Promise<void>;
  /** Logging out takes a moment. */
  leaving: boolean;
}

export interface PrivyState {
  ready: boolean;
  authenticated: boolean;
  walletAddress: string;
  returning: boolean;
  problem: string | null;
  signIn: SignInActions;
  getProvider: () => Promise<WalletProvider | null>;
  createWallet: () => Promise<void>;
  logout: () => Promise<void>;
  leaving: boolean;
}

/** How long a tap on a sign-in button waits for Privy to load. */
const PRIVY_WAIT_MS = 15_000;

const NOT_READY: SignInActions = {
  withWallet: () => {},
  withGoogle: async () => {},
  sendEmailCode: async () => {},
  confirmEmailCode: async () => {},
};

const IrisAuthContext = createContext<IrisAuthContextValue>({
  environment: "checking",
  configured: true,
  ready: false,
  authenticated: false,
  settingUp: false,
  walletAddress: "",
  returning: false,
  problem: null,
  signIn: NOT_READY,
  getProvider: async () => null,
  reconnect: () => {},
  createWallet: async () => {},
  logout: async () => {},
  leaving: false,
});

// Loaded only in ordinary browsers, so MiniPay users never download Privy.
const PrivyBridge = dynamic(() => import("@/components/iris/privy-bridge"), { ssr: false });

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

export function IrisAuthProvider({ children }: { children: ReactNode }) {
  const [environment, setEnvironment] = useState<IrisAuthContextValue["environment"]>("checking");
  const [miniPay, setMiniPay] = useState({ ready: false, address: "" });
  const [privy, setPrivy] = useState<PrivyState | null>(null);

  // The sign-in page shows before Privy has loaded. A tap made in that moment is kept, and happens once it can.
  const live = useRef<SignInActions | null>(null);
  const waiting = useRef<((s: SignInActions) => void)[]>([]);
  const onPrivy = useCallback((s: PrivyState) => {
    setPrivy(s);
    live.current = s.ready ? s.signIn : null;
    if (s.ready) waiting.current.splice(0).forEach((go) => go(s.signIn));
  }, []);
  const [signIn] = useState<SignInActions>(() => {
    const actions = () =>
      live.current
        ? Promise.resolve(live.current)
        : new Promise<SignInActions>((go, fail) => {
            waiting.current.push(go);
            setTimeout(() => fail(new Error("Privy did not load in time.")), PRIVY_WAIT_MS);
          });
    return {
      withWallet: () => void actions().then((s) => s.withWallet(), () => {}),
      withGoogle: async () => (await actions()).withGoogle(),
      sendEmailCode: async (email) => (await actions()).sendEmailCode(email),
      confirmEmailCode: async (code) => (await actions()).confirmEmailCode(code),
    };
  });

  const connectMiniPay = useCallback(async () => {
    try {
      const address = await getMiniPayAddress();
      setMiniPay({ ready: true, address: address ?? "" });
    } catch {
      setMiniPay({ ready: true, address: "" });
    }
  }, []);

  useEffect(() => {
    void fetch("/api/wake", { method: "POST" }).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    void detectMiniPay().then((found) => {
      if (cancelled) return;
      setApp(found ? "minipay" : "browser");
      setEnvironment(found ? "minipay" : "browser");
      if (!found && !PRIVY_APP_ID) {
        console.error(
          "Iris: sign-in is off because NEXT_PUBLIC_PRIVY_APP_ID was missing when this site was built. Add it to your host's environment variables, then redeploy.",
        );
      }
      if (found) void connectMiniPay();
    });
    return () => {
      cancelled = true;
    };
  }, [connectMiniPay]);

  const value = useMemo<IrisAuthContextValue>(() => {
    if (environment === "minipay") {
      return {
        environment,
        configured: true,
        ready: miniPay.ready,
        authenticated: miniPay.address !== "",
        settingUp: false,
        walletAddress: miniPay.address,
        returning: false,
        problem: null,
        signIn: NOT_READY,
        getProvider: async () => getInjectedWallet(),
        reconnect: () => void connectMiniPay(),
        createWallet: async () => {},
        logout: async () => {},
        leaving: false,
      };
    }
    const configured = Boolean(PRIVY_APP_ID);
    return {
      environment,
      configured,
      ready: environment === "browser" && (!configured || Boolean(privy?.ready)),
      // Wait for the wallet too: a new Google or email account gets one a moment after signing in.
      authenticated: Boolean(privy?.authenticated && privy.walletAddress),
      settingUp: Boolean(privy?.authenticated && !privy.walletAddress),
      walletAddress: privy?.walletAddress ?? "",
      returning: privy?.returning ?? false,
      problem: privy?.problem ?? null,
      signIn,
      getProvider: privy?.getProvider ?? (async () => null),
      reconnect: () => {},
      createWallet: privy?.createWallet ?? (async () => {}),
      logout: privy?.logout ?? (async () => {}),
      leaving: privy?.leaving ?? false,
    };
  }, [environment, miniPay, privy, connectMiniPay, signIn]);

  return (
    <IrisAuthContext.Provider value={value}>
      {children}
      {environment === "browser" && PRIVY_APP_ID && <PrivyBridge appId={PRIVY_APP_ID} onState={onPrivy} />}
    </IrisAuthContext.Provider>
  );
}

export function useIrisAuth(): IrisAuthContextValue {
  return useContext(IrisAuthContext);
}
