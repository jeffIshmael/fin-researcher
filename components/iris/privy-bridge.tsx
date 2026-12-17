"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Captcha,
  PrivyProvider,
  useCreateWallet,
  useLoginWithEmail,
  useLoginWithOAuth,
  useModalStatus,
  usePrivy,
  useUser,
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

/** Right after signing in, Privy may still be refreshing the session, and making a wallet fails for a moment. */
const WALLET_WAITS_MS = [0, 700, 1500, 3000, 5000, 8000];
const pause = (ms: number) => new Promise((go) => setTimeout(go, ms));

/**
 * Privy makes wallets inside a hidden frame that loads beside the page. Asked before that frame is up, Privy waits
 * and then opens an error window of its own, so Iris waits for the frame first. Asked anyway after this long.
 */
const FRAME_WAIT_MS = 20_000;
const frameReady = new Promise<void>((yes) => {
  if (typeof window === "undefined") return;
  const heard = (e: MessageEvent) => {
    const said = e.data as { event?: unknown; error?: unknown } | null;
    if (said?.event !== "privy:iframe:ready" || said.error) return;
    window.removeEventListener("message", heard);
    yes();
  };
  window.addEventListener("message", heard);
});

/** Privy can report an error from Google and still sign the person in a moment later. */
const SECOND_THOUGHTS_MS = 4000;
/** Coming back from Google normally takes a second or two. */
const RETURN_TIMEOUT_MS = 20_000;

const cameFromGoogle = () => new URLSearchParams(window.location.search).has("privy_oauth_code");

function Report({ onState }: { onState: (s: PrivyState) => void }) {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const { createWallet } = useCreateWallet();
  const { refreshUser } = useUser();
  const { sendCode, loginWithCode } = useLoginWithEmail();
  // Must stay mounted: this hook is also what finishes the sign-in when Google sends people back.
  const { initOAuth, state: google } = useLoginWithOAuth();
  const { isOpen: windowOpen } = useModalStatus();

  // Only until that sign-in is done. Logging out later must not look like coming back from Google again.
  const [returned, setReturned] = useState(cameFromGoogle);
  const [timedOut, setTimedOut] = useState(false);
  const [settled, setSettled] = useState(false);
  const reported = google.status === "error" ? (google.error ?? new Error("Unknown Google error")) : null;
  const denied = reported !== null && "privyErrorCode" in reported && reported.privyErrorCode === "oauth_user_denied";
  const googleError = denied || settled ? reported : null;
  const returning = returned && !authenticated && !googleError && !timedOut;

  useEffect(() => {
    if (!returning) return;
    const t = setTimeout(() => setTimedOut(true), RETURN_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [returning]);
  const unsure = returning && reported !== null;
  useEffect(() => {
    if (!unsure) return;
    const t = setTimeout(() => setSettled(true), SECOND_THOUGHTS_MS);
    return () => clearTimeout(t);
  }, [unsure]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- signed in: that trip to Google is over
    if (authenticated) setReturned(false);
  }, [authenticated]);

  const [leaving, setLeaving] = useState(false);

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
  const actions = useRef({ login, logout, createWallet, sendCode, loginWithCode, initOAuth, getAccessToken, refreshUser, wallets, walletAddress });
  useEffect(() => {
    actions.current = { login, logout, createWallet, sendCode, loginWithCode, initOAuth, getAccessToken, refreshUser, wallets, walletAddress };
  });

  useEffect(() => {
    setTokenSource(() => (authenticated ? actions.current.getAccessToken() : Promise.resolve(null)));
    return () => setTokenSource(async () => null);
  }, [authenticated]);

  /** Makes the wallet, and keeps trying for a while by itself. Never two at a time. */
  const making = useRef<Promise<void> | null>(null);
  const makeWallet = useCallback(() => {
    making.current ??= (async () => {
      let last: unknown = null;
      await Promise.race([frameReady, pause(FRAME_WAIT_MS)]);
      // Privy notices its frame on the next render.
      await pause(100);
      for (const wait of WALLET_WAITS_MS) {
        await pause(wait);
        if (actions.current.walletAddress) return;
        try {
          if (!(await actions.current.getAccessToken())) continue;
          await actions.current.createWallet();
          return;
        } catch (e) {
          last = e;
          // It may exist already, with only the answer lost.
          const fresh = await actions.current.refreshUser().catch(() => null);
          if (fresh?.wallet) return;
        }
      }
      throw last ?? new Error("Privy did not confirm the session.");
    })().finally(() => {
      making.current = null;
    });
    return making.current;
  }, []);

  // New Google and email accounts have no wallet yet, so make one. The screen offers a retry if all of this fails.
  const madeFor = useRef<string | null>(null);
  const needsWallet = ready && authenticated && user && !walletAddress ? user.id : null;
  useEffect(() => {
    if (!needsWallet || madeFor.current === needsWallet) return;
    madeFor.current = needsWallet;
    makeWallet().catch((e: unknown) => console.error("Iris: could not make a wallet:", e));
  }, [needsWallet, makeWallet]);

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
      createWallet: makeWallet,
      leaving,
      logout: async () => {
        setLeaving(true);
        // Another account gets its own wallet made, and so does this one if it comes back.
        madeFor.current = null;
        try {
          await actions.current.logout();
        } finally {
          setLeaving(false);
        }
      },
    });
  }, [onState, ready, authenticated, walletAddress, returning, problem, leaving, makeWallet]);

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
