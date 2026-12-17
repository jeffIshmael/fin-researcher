"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { uid } from "@/lib/utils";
import { CARD_YEAR } from "@/lib/iris/recap/card";
import type { IrisChatMessage, SectionId, TransactionItem } from "@/lib/iris/types";
import type { WalletScan } from "@/lib/iris/scan";
import { deleteChats } from "@/lib/iris/chats";
import { fetchBalance, finishPending, type AiBalance } from "@/lib/iris/balance";
import type { WalletProvider } from "@/lib/iris/pay";
import { fetchScan } from "@/lib/iris/fetch-scan";
import {
  deleteAllIrisData,
  getCachedScan,
  getHideAmounts,
  getOnboarded,
  getSavedLabels,
  getTheme,
  getWasSignedIn,
  saveChatThread,
  savePersonLabel,
  setCachedScan,
  setHideAmounts as persistHideAmounts,
  setOnboarded,
  setStorageWallet,
  setTheme as persistTheme,
  setWasSignedIn,
} from "@/lib/iris/storage";
import { isMiniPay } from "@/lib/iris/minipay";
import { ChatFrame, OPENING_SCRIPT } from "@/components/opening";
import { AuthScreen, SigningOut } from "@/components/iris/auth-screen";
import { FirstScan } from "@/components/onboarding/first-scan";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { useIrisAuth } from "@/components/iris/privy-provider";
import { ChatScreen } from "@/components/chat/chat-screen";
import { MenuDrawer } from "@/components/iris/menu-drawer";

// Loaded when first needed, so the chat opens fast on slow networks.
const WrappedViewer = dynamic(() => import("@/components/iris/wrapped-viewer").then((m) => m.WrappedViewer), { ssr: false });
const AddFundsSheet = dynamic(() => import("@/components/iris/sheets/add-funds-sheet").then((m) => m.AddFundsSheet), { ssr: false });
const ExplainSheet = dynamic(() => import("@/components/iris/sheets/explain-sheet").then((m) => m.ExplainSheet), { ssr: false });
const NameSheet = dynamic(() => import("@/components/iris/sheets/name-sheet").then((m) => m.NameSheet), { ssr: false });
const MyIrisSection = dynamic(() => import("@/components/iris/sections/my-iris-section").then((m) => m.MyIrisSection), { ssr: false });
const MoneyFlowSection = dynamic(() => import("@/components/iris/sections/money-flow-section").then((m) => m.MoneyFlowSection), { ssr: false });
const PeopleSection = dynamic(() => import("@/components/iris/sections/people-section").then((m) => m.PeopleSection), { ssr: false });
const TokensSection = dynamic(() => import("@/components/iris/sections/tokens-section").then((m) => m.TokensSection), { ssr: false });
const TransactionsSection = dynamic(() => import("@/components/iris/sections/transactions-section").then((m) => m.TransactionsSection), { ssr: false });
const StatementsSection = dynamic(() => import("@/components/iris/sections/statements-section").then((m) => m.StatementsSection), { ssr: false });
const PastChatsSection = dynamic(() => import("@/components/iris/sections/past-chats-section").then((m) => m.PastChatsSection), { ssr: false });
const SettingsSection = dynamic(() => import("@/components/iris/sections/settings-section").then((m) => m.SettingsSection), { ssr: false });
const LegalSection = dynamic(() => import("@/components/iris/sections/legal-section").then((m) => m.LegalSection), { ssr: false });
const HowIrisKnowsSection = dynamic(
  () => import("@/components/iris/sections/how-iris-knows-section").then((m) => m.HowIrisKnowsSection),
  { ssr: false },
);

/** Wallet activity is refreshed quietly when the last look is older than this. */
const RESCAN_AFTER_MS = 6 * 60 * 60 * 1000;

export function AppShell() {
  const auth = useIrisAuth();
  const [hydrated, setHydrated] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [wasSignedIn, setWasSignedInHere] = useState(false);
  const [fromGoogle, setFromGoogle] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = getTheme();
    document.documentElement.dataset.theme = saved;
    // One pass after mount, because these live in browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(saved);
    setShowOnboarding(!getOnboarded());
    setWasSignedInHere(getWasSignedIn() || isMiniPay());
    setFromGoogle(window.location.search.includes("privy_oauth_code"));
    setHideAmounts(getHideAmounts());
    setHydrated(true);
  }, []);

  // Remembered for the next visit.
  const signedOut = auth.ready && !auth.authenticated && !auth.settingUp && !auth.returning;
  useEffect(() => {
    if (auth.authenticated) setWasSignedIn(true);
    else if (signedOut) setWasSignedIn(false);
  }, [auth.authenticated, signedOut]);

  function toggleHideAmounts() {
    persistHideAmounts(!hideAmounts);
    setHideAmounts(!hideAmounts);
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    persistTheme(next);
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }

  const intro = (
    <OnboardingFlow
      onDone={() => {
        setOnboarded();
        setShowOnboarding(false);
      }}
    />
  );

  let view: "first" | "in" | "auth" | "leaving" | "app";
  if (showOnboarding) view = "first";
  else if (auth.leaving) view = "leaving";
  else if (auth.ready) view = auth.authenticated ? "app" : "auth";
  // Sign-in has not loaded yet, so go by last time. MiniPay never shows the sign-in page.
  else view = fromGoogle || (auth.environment !== "minipay" && !wasSignedIn) ? "auth" : "in";

  const signInPage = (returning: boolean) => <AuthScreen {...auth} environment={auth.environment === "minipay" ? "minipay" : "browser"} returning={returning} />;

  return (
    <main className="flex min-h-dvh w-full justify-center bg-bg">
      <div className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-bg min-[431px]:border-x min-[431px]:border-border">
        {!hydrated ? (
          // In the page as it is sent. The script picks one, so the first page is there before the app has loaded.
          <>
            <script dangerouslySetInnerHTML={{ __html: OPENING_SCRIPT }} />
            <div key="first" className="open-first h-full">{intro}</div>
            <div key="in" className="open-in h-full"><ChatFrame /></div>
            <div key="auth" className="open-out h-full">{signInPage(false)}</div>
            <div key="back" className="open-back h-full">{signInPage(true)}</div>
          </>
        ) : (
          <>
            {view === "first" && <div key="first" className="h-full">{intro}</div>}
            {view === "in" && <div key="in" className="h-full"><ChatFrame showNetwork={auth.environment === "browser"} /></div>}
            {view === "auth" && <div key="auth" className="h-full">{signInPage(auth.returning || (fromGoogle && !auth.ready))}</div>}
            {view === "leaving" && <SigningOut />}
            {view === "app" && (
              // Keyed by wallet: switching wallets starts clean with that wallet's own balance, names and chats.
              <SignedIn
                key={auth.walletAddress.toLowerCase()}
                walletAddress={auth.walletAddress}
                inMiniPay={auth.environment === "minipay"}
                getProvider={auth.getProvider}
                onSignOut={auth.environment === "browser" ? () => void auth.logout() : undefined}
                hideAmounts={hideAmounts}
                onToggleHideAmounts={toggleHideAmounts}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}

function SignedIn({
  walletAddress,
  inMiniPay,
  getProvider,
  onSignOut,
  hideAmounts,
  onToggleHideAmounts,
  theme,
  onToggleTheme,
}: {
  walletAddress: string;
  inMiniPay: boolean;
  getProvider: () => Promise<WalletProvider | null>;
  onSignOut?: () => void;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}) {
  // This only ever renders in the browser, after sign-in, so storage is safe to read here.
  const [saved] = useState(() => {
    setStorageWallet(walletAddress);
    return { scan: getCachedScan(), labels: getSavedLabels() };
  });
  const [scan, setScan] = useState<WalletScan | null>(saved.scan);
  const [introDone, setIntroDone] = useState(saved.scan !== null);
  const [labels, setLabels] = useState(saved.labels);
  /** Null until the server has said. Questions are allowed meanwhile; the server decides. */
  const [balance, setBalance] = useState<AiBalance | null>(null);
  const setBalanceUsd = useCallback((usd: number) => setBalance((b) => (b ? { ...b, usd } : b)), []);

  const [chatId, setChatId] = useState(uid);
  const [messages, setMessages] = useState<IrisChatMessage[]>([]);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  /** Set when another page opens Transactions about one wallet. Going back returns to that page. */
  const [transactionsFor, setTransactionsFor] = useState<{ person: string; from: SectionId } | null>(null);
  /** Whose year is on screen, and which one. */
  const [wrapped, setWrapped] = useState<{ wallet: string; year: number } | null>(null);
  const [explainTx, setExplainTx] = useState<TransactionItem | null>(null);
  const [namingAddress, setNamingAddress] = useState<string | null>(null);
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const rememberScan = useCallback(
    (next: WalletScan) => {
      setCachedScan(next);
      setScan(next);
    },
    [],
  );

  const refreshBalance = useCallback(async () => {
    const next = await fetchBalance(walletAddress);
    if (next) setBalance(next);
  }, [walletAddress]);
  useEffect(() => {
    // Both only set state once the server has answered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshBalance().then(async () => {
      const usd = await finishPending(walletAddress);
      if (usd !== null) setBalanceUsd(usd);
    });
  }, [walletAddress, refreshBalance, setBalanceUsd]);

  useEffect(() => {
    if (!saved.scan || Date.now() - saved.scan.scannedAt < RESCAN_AFTER_MS) return;
    const controller = new AbortController();
    fetchScan(walletAddress, controller.signal)
      .then(rememberScan)
      .catch(() => {
        /* keep showing the last look */
      });
    return () => controller.abort();
  }, [saved, walletAddress, rememberScan]);

  // Someone went to the chat before the first look was finished: finish it in the background.
  const missing = introDone && scan === null;
  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    fetchScan(walletAddress, controller.signal)
      .then(rememberScan)
      .catch(() => {
        /* the chat looks things up by itself */
      });
    return () => controller.abort();
  }, [missing, walletAddress, rememberScan]);

  useEffect(() => {
    if (messages.length > 0) saveChatThread(chatId, messages);
  }, [chatId, messages]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const clearPendingPrompt = useCallback(() => setPendingPrompt(null), []);

  function startNewChat() {
    setMessages([]);
    setChatId(uid());
  }

  const page = {
    walletAddress,
    labels,
    hideAmounts,
    onAsk: (question: string) => {
      setActiveSection(null);
      setTransactionsFor(null);
      setPendingPrompt(question);
    },
    onNamePerson: setNamingAddress,
    onSeeTransactions: (address: string) => {
      setTransactionsFor(activeSection ? { person: address, from: activeSection } : null);
      setActiveSection("transactions");
    },
    onToast: setToast,
    onBack: () => {
      setActiveSection(transactionsFor?.from ?? null);
      setTransactionsFor(null);
    },
  };

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(walletAddress);
      setToast("Address copied");
    } catch {
      setToast("Couldn't copy the address");
    }
  }

  if (!introDone) {
    return (
      <FirstScan
        walletAddress={walletAddress}
        hideAmounts={hideAmounts}
        onScanned={rememberScan}
        onStart={(question) => {
          if (question) setPendingPrompt(question);
          setIntroDone(true);
        }}
      />
    );
  }

  return (
    <>
      <ChatScreen
        key={chatId}
        messages={messages}
        setMessages={setMessages}
        scan={scan}
        chatId={chatId}
        outOfBalance={balance !== null && balance.topUp !== null && balance.usd <= 0 && !balance.locked}
        onBalance={setBalanceUsd}
        walletAddress={walletAddress}
        inMiniPay={inMiniPay}
        currency="USD"
        language="en"
        hideAmounts={hideAmounts}
        labels={labels}
        onOpenMenu={() => {
          setMenuOpen(true);
          void refreshBalance();
        }}
        onNewChat={startNewChat}
        onPastChats={() => setActiveSection("past-chats")}
        onExplainTx={setExplainTx}
        onNamePerson={setNamingAddress}
        onOpenSafety={() => setPendingPrompt("Is my wallet safe?")}
        onAddFunds={() => setAddFundsOpen(true)}
        onOpenWrapped={(of) => setWrapped(of ?? { wallet: walletAddress, year: CARD_YEAR })}
        onToast={setToast}
        pendingPrompt={pendingPrompt}
        onClearPendingPrompt={clearPendingPrompt}
      />

      {activeSection && (
        <div className="absolute inset-0 z-30 bg-bg">
          {activeSection === "my-iris" && <MyIrisSection {...page} />}
          {activeSection === "money-flow" && <MoneyFlowSection {...page} />}
          {activeSection === "people" && <PeopleSection {...page} />}
          {activeSection === "tokens" && <TokensSection {...page} />}
          {activeSection === "transactions" && <TransactionsSection {...page} person={transactionsFor?.person ?? null} />}
          {activeSection === "statements" && <StatementsSection walletAddress={walletAddress} onToast={setToast} onBack={page.onBack} />}
          {activeSection === "past-chats" && (
            <PastChatsSection
              walletAddress={walletAddress}
              labels={labels}
              onSelectChat={(chat) => {
                setChatId(chat.id);
                setMessages(chat.messages);
                setActiveSection(null);
              }}
              onBack={() => setActiveSection(null)}
            />
          )}
          {activeSection === "settings" && (
            <SettingsSection
              theme={theme}
              hideAmounts={hideAmounts}
              onToggleTheme={onToggleTheme}
              onToggleHideAmounts={onToggleHideAmounts}
              onDeleteData={() => {
                void deleteChats(walletAddress).then((done) => {
                  if (!done) return setToast("Couldn't delete just now. Try again.");
                  deleteAllIrisData();
                  setLabels({});
                  startNewChat();
                  setActiveSection(null);
                  setToast("Deleted");
                });
              }}
              onSignOut={onSignOut}
              onBack={() => setActiveSection(null)}
            />
          )}
          {activeSection === "how-iris-knows" && <HowIrisKnowsSection onBack={() => setActiveSection(null)} />}
          {(activeSection === "terms" || activeSection === "privacy") && <LegalSection id={activeSection} onBack={() => setActiveSection(null)} />}
        </div>
      )}

      <MenuDrawer
        open={menuOpen}
        balanceUsd={balance?.topUp ? balance.usd : null}
        hideAmounts={hideAmounts}
        walletAddress={walletAddress}
        onCopyAddress={inMiniPay ? undefined : () => void copyAddress()}
        onClose={() => setMenuOpen(false)}
        onNewChat={startNewChat}
        onSelectSection={(id) => (id === "wrapped" ? setWrapped({ wallet: walletAddress, year: CARD_YEAR }) : setActiveSection(id))}
        onAddFunds={() => setAddFundsOpen(true)}
        onLogOut={onSignOut}
      />

      {explainTx && (
        <ExplainSheet
          tx={explainTx}
          labels={labels}
          currency="USD"
          hideAmounts={hideAmounts}
          onClose={() => setExplainTx(null)}
          onAskIris={(tx) => setPendingPrompt(`Explain transaction ${tx.hash}`)}
        />
      )}

      {addFundsOpen && (
        <AddFundsSheet
          open
          walletAddress={walletAddress}
          inMiniPay={inMiniPay}
          getProvider={getProvider}
          balance={balance}
          currency="USD"
          hideAmounts={hideAmounts}
          onClose={() => setAddFundsOpen(false)}
          onSuccess={(usd) => {
            setBalanceUsd(usd);
            void refreshBalance();
          }}
        />
      )}

      {wrapped && (
        <WrappedViewer
          walletAddress={wrapped.wallet}
          year={wrapped.year}
          ownWallet={walletAddress}
          labels={labels}
          hideAmounts={hideAmounts}
          onNamePerson={setNamingAddress}
          onClose={() => setWrapped(null)}
          onToast={setToast}
        />
      )}

      {namingAddress && (
        <NameSheet
          address={namingAddress}
          initialLabel={labels[namingAddress.toLowerCase()]}
          onClose={() => setNamingAddress(null)}
          onSave={(address, label) => setLabels(savePersonLabel(address, label))}
        />
      )}

      {toast && (
        <div role="status" className="pointer-events-none absolute bottom-24 left-4 right-4 z-50 flex justify-center">
          <p className="iris-line-in rounded-full bg-accent px-4 py-2.5 type-small text-on-accent">{toast}</p>
        </div>
      )}
    </>
  );
}
