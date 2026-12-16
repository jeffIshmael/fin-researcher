"use client";

import { memo, useEffect, useRef, useState } from "react";
import {
  Captcha,
  PrivyProvider,
  useCreateWallet,
  useLoginWithEmail,
  useLoginWithOAuth,
  useModalStatus,
  usePrivy,
  useWallets,
  type PrivyClientConfig,
} from "@privy-io/react-auth";
import type { PrivyState } from "@/components/iris/privy-provider";
import { setTokenSource } from "@/lib/iris/session";
import { signInProblem } from "@/lib/iris/sign-in";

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
  // Iris makes the wallet itself. Privy only does it for people who sign in through Privy's own window.
  embeddedWallets: { ethereum: { createOnLogin: "off" } },
  defaultChain: CELO_CHAIN,
  supportedChains: [CELO_CHAIN],
};

/** Coming back from Google normally takes a second or two. */
const RETURN_TIMEOUT_MS = 20_000;

const cameFromGoogle = () => new URLSearchParams(window.location.search).has("privy_oauth_code");

function Report({ onState }: { onState: (s: PrivyState) => void }) {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const { createWallet } = useCreateWallet();
  const { sendCode, loginWithCode } = useLoginWithEmail();
  // Must stay mounted: this hook is also what finishes the sign-in when Google sends people back.
  const { initOAuth, state: google } = useLoginWithOAuth();
  const { isOpen: windowOpen } = useModalStatus();

  const [returned] = useState(cameFromGoogle);
  const [timedOut, setTimedOut] = useState(false);
  const googleError = google.status === "error" ? (google.error ?? new Error("Unknown Google error")) : null;
  const returning = returned && !authenticated && !googleError && !timedOut;

  useEffect(() => {
    if (!returning) return;
    const t = setTimeout(() => setTimedOut(true), RETURN_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [returning]);

  const [problem, setProblem] = useState<string | null>(null);
  const failed = returned && !authenticated ? (googleError ?? (timedOut ? "timeout" : null)) : null;
  useEffect(() => {
    // Logs once and turns the error into words; the error object itself is external state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProblem(failed ? signInProblem(failed, "google") : null);
  }, [failed]);

  // Only this account's own wallet counts. Other wallets installed in the browser belong to someone else's sign-in.
  const walletAddress = user?.wallet?.address ?? wallets.find((w) => w.walletClientType === "privy")?.address ?? "";

  // Privy returns new functions on every render. Reporting those upwards would re-render this component
  // and loop forever, so they are kept in a ref and never trigger a report.
  const actions = useRef({ login, logout, createWallet, sendCode, loginWithCode, initOAuth, getAccessToken, wallets });
  useEffect(() => {
    actions.current = { login, logout, createWallet, sendCode, loginWithCode, initOAuth, getAccessToken, wallets };
  });

  useEffect(() => {
    setTokenSource(() => (authenticated ? actions.current.getAccessToken() : Promise.resolve(null)));
    return () => setTokenSource(async () => null);
  }, [authenticated]);

  // New Google and email accounts have no wallet yet, so make one. Tried once; the screen offers a retry.
  const madeFor = useRef<string | null>(null);
  const needsWallet = ready && authenticated && user && !walletAddress ? user.id : null;
  useEffect(() => {
    if (!needsWallet || madeFor.current === needsWallet) return;
    madeFor.current = needsWallet;
    actions.current.createWallet().catch((e: unknown) => console.error("Iris: could not make a wallet:", e));
  }, [needsWallet]);

  useEffect(() => {
    onState({
      ready,
      authenticated,
      walletAddress,
      returning,
      problem,
      signIn: {
        withWallet: () => actions.current.login({ loginMethods: ["wallet"] }),
        withGoogle: () => actions.current.initOAuth({ provider: "google" }),
        sendEmailCode: (email) => actions.current.sendCode({ email }),
        confirmEmailCode: (code) => actions.current.loginWithCode({ code }),
      },
      getProvider: async () => {
        const wallet = actions.current.wallets.find((w) => w.address.toLowerCase() === walletAddress.toLowerCase());
        if (!wallet) return null;
        // Wallets such as MetaMask may be on another network.
        if (wallet.chainId !== `eip155:${CELO_CHAIN.id}`) await wallet.switchChain(CELO_CHAIN.id);
        return wallet.getEthereumProvider();
      },
      createWallet: async () => {
        await actions.current.createWallet();
      },
      logout: () => actions.current.logout(),
    });
  }, [onState, ready, authenticated, walletAddress, returning, problem]);

  // Invisible, and empty unless bot protection is on in Privy. Privy's own window brings its own, and only one may exist.
  return ready && !authenticated && !windowOpen ? <Captcha /> : null;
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
