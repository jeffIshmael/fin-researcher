"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { detectMiniPay, getMiniPayAddress } from "@/lib/iris/minipay";

export type SignInMethod = "wallet" | "email" | "google";

export interface IrisAuthContextValue {
  /** "minipay": connected by MiniPay itself. "browser": signs in with Privy. */
  environment: "checking" | "minipay" | "browser";
  configured: boolean;
  ready: boolean;
  authenticated: boolean;
  /** Signed in, but the new wallet is still being made. */
  settingUp: boolean;
  walletAddress: string;
  /** Opens Privy at one sign-in method, or tries the MiniPay connection again. */
  login: (method?: SignInMethod) => void;
  /** Makes the wallet by hand, for when Privy signed someone in but did not finish making it. */
  createWallet: () => Promise<void>;
  logout: () => Promise<void>;
}

export interface PrivyState {
  ready: boolean;
  authenticated: boolean;
  walletAddress: string;
  login: (method?: SignInMethod) => void;
  createWallet: () => Promise<void>;
  logout: () => Promise<void>;
}

const IrisAuthContext = createContext<IrisAuthContextValue>({
  environment: "checking",
  configured: true,
  ready: false,
  authenticated: false,
  settingUp: false,
  walletAddress: "",
  login: () => {},
  createWallet: async () => {},
  logout: async () => {},
});

// Loaded only in ordinary browsers, so MiniPay users never download Privy.
const PrivyBridge = dynamic(() => import("@/components/iris/privy-bridge"), { ssr: false });

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

export function IrisAuthProvider({ children }: { children: ReactNode }) {
  const [environment, setEnvironment] = useState<IrisAuthContextValue["environment"]>("checking");
  const [miniPay, setMiniPay] = useState({ ready: false, address: "" });
  const [privy, setPrivy] = useState<PrivyState | null>(null);

  const connectMiniPay = useCallback(async () => {
    try {
      const address = await getMiniPayAddress();
      setMiniPay({ ready: true, address: address ?? "" });
    } catch {
      setMiniPay({ ready: true, address: "" });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void detectMiniPay().then((found) => {
      if (cancelled) return;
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
        login: () => void connectMiniPay(),
        createWallet: async () => {},
        logout: async () => {},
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
      login: privy?.login ?? (() => {}),
      createWallet: privy?.createWallet ?? (async () => {}),
      logout: privy?.logout ?? (async () => {}),
    };
  }, [environment, miniPay, privy, connectMiniPay]);

  return (
    <IrisAuthContext.Provider value={value}>
      {children}
      {environment === "browser" && PRIVY_APP_ID && <PrivyBridge appId={PRIVY_APP_ID} onState={setPrivy} />}
    </IrisAuthContext.Provider>
  );
}

export function useIrisAuth(): IrisAuthContextValue {
  return useContext(IrisAuthContext);
}
