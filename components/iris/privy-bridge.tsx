"use client";

import { memo, useEffect, useRef } from "react";
import { PrivyProvider, useCreateWallet, usePrivy, useWallets, type PrivyClientConfig } from "@privy-io/react-auth";
import type { PrivyState } from "@/components/iris/privy-provider";

const CELO_CHAIN = {
  id: 42220,
  name: "Celo",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: { default: { http: ["https://forno.celo.org"] } },
  blockExplorers: { default: { name: "Celoscan", url: "https://celoscan.io" } },
};

const CONFIG: PrivyClientConfig = {
  loginMethods: ["wallet", "google", "email"],
  appearance: { theme: "dark", accentColor: "#D6C2F5" },
  embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
  defaultChain: CELO_CHAIN,
  supportedChains: [CELO_CHAIN],
};

function Report({ onState }: { onState: (s: PrivyState) => void }) {
  const { ready, authenticated, user, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const { createWallet } = useCreateWallet();
  // The wallet this account signed in with comes first. Other wallets installed in the browser are only a fallback.
  const walletAddress = user?.wallet?.address ?? wallets[0]?.address ?? "";

  // Privy returns new login and logout functions on every render. Reporting those upwards would
  // re-render this component and loop forever, so they are kept in a ref and never trigger a report.
  const actions = useRef({ login, logout, createWallet });
  useEffect(() => {
    actions.current = { login, logout, createWallet };
  });

  useEffect(() => {
    onState({
      ready,
      authenticated,
      walletAddress,
      // Through Privy's own window on purpose: it only makes wallets for new accounts that sign in there.
      login: (method) => actions.current.login(method ? { loginMethods: [method] } : undefined),
      createWallet: async () => {
        await actions.current.createWallet();
      },
      logout: () => actions.current.logout(),
    });
  }, [onState, ready, authenticated, walletAddress]);

  return null;
}

/** Runs Privy beside the app and reports its state, so signing in never remounts a screen. */
function PrivyBridge({ appId, onState }: { appId: string; onState: (s: PrivyState) => void }) {
  return (
    <PrivyProvider appId={appId} clientId={process.env.NEXT_PUBLIC_PRIVY_CLIENT_ID || undefined} config={CONFIG}>
      <Report onState={onState} />
    </PrivyProvider>
  );
}

export default memo(PrivyBridge);
