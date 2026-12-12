"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { uid } from "@/lib/utils";
import type { IrisChatMessage, SectionId, TransactionItem } from "@/lib/iris/types";
import {
  deleteAllIrisData,
  dismissWrappedTeaserFor7Days,
  getCurrency,
  getHideAmounts,
  getLanguage,
  getLastActiveAt,
  getOnboarded,
  getPastChats,
  getSavedLabels,
  getTheme,
  isWrappedTeaserDismissed,
  saveChatThread,
  savePersonLabel,
  setCurrency as persistCurrency,
  setHideAmounts as persistHideAmounts,
  setLanguage as persistLanguage,
  setOnboarded,
  setTheme as persistTheme,
  touchLastActiveAt,
} from "@/lib/iris/storage";
import { balanceService, WELCOME_BALANCE_USD } from "@/lib/iris/balance";
import {
  MOCK_ACTIVITY,
  MOCK_PEOPLE,
  MOCK_PERMISSIONS,
  MOCK_SNAPSHOT,
  MOCK_WEATHER,
  MOCK_WRAPPED_2026,
} from "@/lib/iris/mock-data";
import { SplashScreen } from "@/components/iris/splash-screen";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { ChatScreen } from "@/components/chat/chat-screen";
import { MenuDrawer } from "@/components/iris/menu-drawer";
import { ExplainSheet } from "@/components/iris/sheets/explain-sheet";
import { NameSheet } from "@/components/iris/sheets/name-sheet";
import { AddFundsSheet } from "@/components/iris/sheets/add-funds-sheet";
import { SnapshotSection } from "@/components/iris/sections/snapshot-section";
import { PeopleSection } from "@/components/iris/sections/people-section";
import { ActivitySection } from "@/components/iris/sections/activity-section";
import { MyMonthSection } from "@/components/iris/sections/my-month-section";
import { SafetySection } from "@/components/iris/sections/safety-section";
import { StatementsSection } from "@/components/iris/sections/statements-section";
import { PastChatsSection } from "@/components/iris/sections/past-chats-section";
import { SettingsSection } from "@/components/iris/sections/settings-section";
import { HowIrisKnowsSection } from "@/components/iris/sections/how-iris-knows-section";

const WrappedViewer = dynamic(
  () => import("@/components/iris/wrapped-viewer").then((m) => m.WrappedViewer),
  { ssr: false },
);

export function AppShell() {
  const [hydrated, setHydrated] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [chatId, setChatId] = useState("session-initial");
  const [messages, setMessages] = useState<IrisChatMessage[]>([]);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const [balanceUsd, setBalanceUsd] = useState(WELCOME_BALANCE_USD);
  const [hideAmounts, setHideAmounts] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [currency, setCurrency] = useState("USD");
  const [language, setLanguage] = useState("en");
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [wrappedDismissed, setWrappedDismissed] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [wrappedOpen, setWrappedOpen] = useState(false);

  const [explainTx, setExplainTx] = useState<TransactionItem | null>(null);
  const [namingAddress, setNamingAddress] = useState<string | null>(null);
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const lang = getLanguage();
    document.documentElement.lang = lang;
    const savedTheme = getTheme();
    document.documentElement.dataset.theme = savedTheme;

    const last = getLastActiveAt();
    touchLastActiveAt();

    let cancelled = false;
    balanceService.getBalance().then((bal) => {
      if (cancelled) return;
      setShowOnboarding(!getOnboarded());
      setHideAmounts(getHideAmounts());
      setTheme(savedTheme);
      setCurrency(getCurrency());
      setLanguage(lang);
      setLabels(getSavedLabels());
      setWrappedDismissed(isWrappedTeaserDismissed());
      if (last && Date.now() - last > 6 * 60 * 60 * 1000) {
        setMessages([]);
        setChatId(uid());
      }
      setBalanceUsd(bal);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save chat thread locally whenever messages update
  useEffect(() => {
    if (!hydrated || messages.length === 0) return;
    saveChatThread(chatId, messages);
    touchLastActiveAt();
  }, [chatId, messages, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  function handleCompleteOnboarding() {
    setOnboarded();
    setShowOnboarding(false);
  }

  function handleToggleHideAmounts() {
    setHideAmounts((prev) => {
      const next = !prev;
      persistHideAmounts(next);
      return next;
    });
  }

  function handleToggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      persistTheme(next);
      document.documentElement.dataset.theme = next;
      return next;
    });
  }

  function handleSaveLabel(address: string, label: string) {
    const next = savePersonLabel(address, label);
    setLabels(next);
  }

  function handleSelectSection(id: SectionId) {
    if (id === "wrapped") {
      setWrappedOpen(true);
      return;
    }
    setActiveSection(id);
  }

  function handleDeleteData() {
    deleteAllIrisData();
    setLabels({});
    setMessages([]);
    setChatId(uid());
    setActiveSection(null);
    showToast("Your saved names and chats were deleted.");
  }

  return (
    <main className="flex min-h-dvh w-full justify-center bg-bg">
      <div className="relative flex h-dvh w-full min-w-[360px] max-w-[430px] flex-col overflow-hidden bg-bg min-[431px]:border-x min-[431px]:border-border">
        {!splashDone && (
          <SplashScreen ready={hydrated} onDone={() => setSplashDone(true)} />
        )}

        {splashDone && showOnboarding && (
          <OnboardingFlow onDone={handleCompleteOnboarding} />
        )}

        {splashDone && !showOnboarding && (
          <>
            <ChatScreen
              messages={messages}
              setMessages={setMessages}
              weather={MOCK_WEATHER}
              balanceUsd={balanceUsd}
              currency={currency}
              language={language}
              hideAmounts={hideAmounts}
              theme={theme}
              labels={labels}
              wrappedDismissed={wrappedDismissed}
              onToggleHideAmounts={handleToggleHideAmounts}
              onToggleTheme={handleToggleTheme}
              onOpenMenu={() => setMenuOpen(true)}
              onExplainTx={(tx) => setExplainTx(tx)}
              onNamePerson={(addr) => setNamingAddress(addr)}
              onOpenSafety={() => setActiveSection("safety")}
              onAddFunds={() => setAddFundsOpen(true)}
              onOpenWrapped={() => setWrappedOpen(true)}
              onDismissWrapped={() => {
                dismissWrappedTeaserFor7Days();
                setWrappedDismissed(true);
              }}
              onToast={showToast}
              pendingPrompt={pendingPrompt}
              onClearPendingPrompt={() => setPendingPrompt(null)}
            />

            {activeSection && (
              <div className="absolute inset-0 z-30 bg-bg">
                {activeSection === "snapshot" && (
                  <SnapshotSection
                    data={MOCK_SNAPSHOT}
                    currency={currency}
                    hideAmounts={hideAmounts}
                    onBack={() => setActiveSection(null)}
                  />
                )}
                {activeSection === "people" && (
                  <PeopleSection
                    people={MOCK_PEOPLE}
                    labels={labels}
                    currency={currency}
                    hideAmounts={hideAmounts}
                    onNamePerson={(addr) => setNamingAddress(addr)}
                    onBack={() => setActiveSection(null)}
                  />
                )}
                {activeSection === "activity" && (
                  <ActivitySection
                    items={MOCK_ACTIVITY}
                    labels={labels}
                    currency={currency}
                    hideAmounts={hideAmounts}
                    onExplainTx={(tx) => setExplainTx(tx)}
                    onBack={() => setActiveSection(null)}
                  />
                )}
                {activeSection === "my-month" && (
                  <MyMonthSection
                    currency={currency}
                    hideAmounts={hideAmounts}
                    onOpenWrapped={() => setWrappedOpen(true)}
                    onBack={() => setActiveSection(null)}
                  />
                )}
                {activeSection === "safety" && (
                  <SafetySection
                    permissions={MOCK_PERMISSIONS}
                    onBack={() => setActiveSection(null)}
                    onToast={showToast}
                  />
                )}
                {activeSection === "statements" && (
                  <StatementsSection
                    currency={currency}
                    hideAmounts={hideAmounts}
                    labels={labels}
                    onBack={() => setActiveSection(null)}
                    onToast={showToast}
                  />
                )}
                {activeSection === "past-chats" && (
                  <PastChatsSection
                    chats={getPastChats()}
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
                    language={language}
                    currency={currency}
                    hideAmounts={hideAmounts}
                    onChangeLanguage={(lang) => {
                      setLanguage(lang);
                      persistLanguage(lang);
                      document.documentElement.lang = lang;
                    }}
                    onChangeCurrency={(cur) => {
                      setCurrency(cur);
                      persistCurrency(cur);
                    }}
                    onToggleHideAmounts={handleToggleHideAmounts}
                    onDeleteData={handleDeleteData}
                    onBack={() => setActiveSection(null)}
                  />
                )}
                {activeSection === "how-iris-knows" && (
                  <HowIrisKnowsSection onBack={() => setActiveSection(null)} />
                )}
              </div>
            )}

            <MenuDrawer
              open={menuOpen}
              activeSection={activeSection}
              balanceUsd={balanceUsd}
              currency={currency}
              hideAmounts={hideAmounts}
              onClose={() => setMenuOpen(false)}
              onSelectSection={handleSelectSection}
              onAddFunds={() => setAddFundsOpen(true)}
            />

            <ExplainSheet
              tx={explainTx}
              labels={labels}
              currency={currency}
              hideAmounts={hideAmounts}
              onClose={() => setExplainTx(null)}
              onAskIris={(tx) => {
                setActiveSection(null);
                setPendingPrompt(`Explain transaction ${tx.hash}`);
              }}
            />

            <NameSheet
              address={namingAddress}
              initialLabel={namingAddress ? labels[namingAddress.toLowerCase()] : undefined}
              onClose={() => setNamingAddress(null)}
              onSave={handleSaveLabel}
            />

            <AddFundsSheet
              open={addFundsOpen}
              currency={currency}
              hideAmounts={hideAmounts}
              onClose={() => setAddFundsOpen(false)}
              onSuccess={(newBal) => setBalanceUsd(newBal)}
            />

            {wrappedOpen && (
              <WrappedViewer
                data={MOCK_WRAPPED_2026}
                labels={labels}
                currency={currency}
                globalHideAmounts={hideAmounts}
                onNamePerson={(addr) => setNamingAddress(addr)}
                onClose={() => setWrappedOpen(false)}
                onToast={showToast}
              />
            )}

            {toast && (
              <div
                role="status"
                className="pointer-events-none absolute bottom-20 left-4 right-4 z-50 flex justify-center"
              >
                <div className="rounded-[16px] border border-border bg-surface px-4 py-2.5 type-small text-text">
                  {toast}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
