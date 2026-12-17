"use client";

import { useEffect, useState } from "react";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatHeader } from "@/components/chat/chat-header";

/** Past this, say that it takes long. */
const SLOW_MS = 10_000;
const nothing = () => {};

/**
 * Picks the first page before anything is drawn, from what this browser remembers: "first" for a first visit, "in" for
 * someone who was signed in, "out" for someone who was not, "back" on the way back from Google. It runs while the page is
 * still being read, so nobody sees a wrong page, a blank one or the wrong colours first.
 */
export const OPENING_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem("iris_theme");if(t)d.dataset.theme=t;if(!s.getItem("iris_onboarded"))return;var e=window.ethereum,i=s.getItem("iris_signed_in"),k=i?i==="1":Object.keys(s).some(function(x){return x.indexOf("iris_scan")===0});d.dataset.open=location.search.indexOf("privy_oauth_code")>-1?"back":k||(e&&e.isMiniPay)?"in":"out"}catch(_){}})()`;

/** The chat page while the wallet is being connected: the same frame, so nothing moves when the rest appears. */
export function ChatFrame({ showNetwork = false }: { showNetwork?: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex h-full flex-col bg-bg" aria-busy>
      <ChatHeader showNetwork={showNetwork} inConversation={false} onOpenMenu={nothing} onNewChat={nothing} onPastChats={nothing} />
      <div className="flex min-h-0 flex-1 items-center justify-center px-6">
        {slow && <p className="iris-line-in text-center type-body text-text-muted">Still connecting. Check your internet, or open Iris again.</p>}
      </div>
      <ChatComposer onSend={nothing} onStop={nothing} onTyping={nothing} isAnswering={false} disabled />
    </div>
  );
}
