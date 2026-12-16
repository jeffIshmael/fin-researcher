"use client";

import { useEffect, useState } from "react";
import { loadChats } from "@/lib/iris/chats";
import { getPastChats } from "@/lib/iris/storage";
import type { SavedChat } from "@/lib/iris/types";
import { SectionHeader } from "@/components/iris/sections/section-header";

export function PastChatsSection({
  walletAddress,
  labels,
  onSelectChat,
  onBack,
}: {
  walletAddress: string;
  labels: Record<string, string>;
  onSelectChat: (chat: SavedChat) => void;
  onBack: () => void;
}) {
  // What is on this phone shows at once; the rest joins when the server answers.
  const [chats, setChats] = useState<SavedChat[]>(getPastChats);
  useEffect(() => {
    let open = true;
    void loadChats(walletAddress, getPastChats(), labels).then((all) => {
      if (open) setChats(all);
    });
    return () => {
      open = false;
    };
  }, [walletAddress, labels]);

  return (
    <div className="iris-screen-in flex h-full flex-col bg-bg">
      <SectionHeader title="Past chats" onBack={onBack} />
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
        {chats.length === 0 ? (
          <div className="rounded-[20px] border border-border bg-surface p-4">
            <p className="type-body text-text-muted">Your chats will be kept here.</p>
          </div>
        ) : (
          chats.map((chat) => (
            <button
              key={chat.id}
              type="button"
              onClick={() => onSelectChat(chat)}
              className="w-full rounded-[20px] border border-border bg-surface p-4 text-left"
            >
              <p className="type-body truncate font-semibold text-text">{chat.title}</p>
              <p className="type-caption mt-1 text-text-muted">
                {new Date(chat.updatedAt).toLocaleDateString()}
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

