"use client";

import { useState } from "react";
import { NetworkPicker } from "@/components/chat/network-picker";
import { CHAINS, type Chain } from "@/lib/iris/chains";
import { IconHistory, IconMenu, IconNewChat } from "@/components/iris/icons";

export function ChatHeader({
  inConversation,
  onOpenMenu,
  onNewChat,
  onPastChats,
}: {
  inConversation: boolean;
  onOpenMenu: () => void;
  onNewChat: () => void;
  onPastChats: () => void;
}) {
  const [chain, setChain] = useState<Chain>(CHAINS[0]);
  const button = "flex h-11 w-11 items-center justify-center rounded-full text-text";
  return (
    <header className="flex shrink-0 items-center px-2 pb-1 pt-[max(6px,env(safe-area-inset-top))]">
      <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={button}>
        <IconMenu />
      </button>
      <p className="flex-1 pl-1 text-[19px] font-bold text-text">Iris</p>
      <NetworkPicker chain={chain} onChange={setChain} />
      {inConversation ? (
        <button type="button" onClick={onNewChat} aria-label="New chat" className={button}>
          <IconNewChat />
        </button>
      ) : (
        <button type="button" onClick={onPastChats} aria-label="Past chats" className={button}>
          <IconHistory />
        </button>
      )}
    </header>
  );
}
