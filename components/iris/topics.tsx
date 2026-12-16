import type { ReactNode } from "react";
import { IconActivity, IconBag, IconDocument, IconFee, IconFlow, IconRepeat } from "@/components/iris/icons";

export type TopicId = "spending" | "flow" | "recurring" | "transactions" | "fees" | "statements";

/** What Iris covers, shown in onboarding. */
export const TOPICS: Record<TopicId, { label: string; icon: ReactNode }> = {
  spending: { label: "Spending", icon: <IconBag className="h-4 w-4" /> },
  flow: { label: "Cash flow", icon: <IconFlow className="h-4 w-4" /> },
  recurring: { label: "Recurring payments", icon: <IconRepeat className="h-4 w-4" /> },
  transactions: { label: "Transactions", icon: <IconActivity className="h-4 w-4" /> },
  fees: { label: "Fees", icon: <IconFee className="h-4 w-4" /> },
  statements: { label: "Statements", icon: <IconDocument className="h-4 w-4" /> },
};

export function TopicIcon({ id }: { id: TopicId }) {
  return (
    <span
      aria-hidden
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#101010]"
      style={{ background: `var(--tint-${id})` }}
    >
      {TOPICS[id].icon}
    </span>
  );
}
