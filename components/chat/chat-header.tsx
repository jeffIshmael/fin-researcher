"use client";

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
  const button = "flex h-11 w-11 items-center justify-center rounded-full text-text";
  return (
    <header className="flex shrink-0 items-center justify-between px-2 pb-1 pt-[max(6px,env(safe-area-inset-top))]">
      <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={button}>
        <IconMenu />
      </button>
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
