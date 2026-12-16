// Chats kept on the server, so they are still there after changing phones.
import type { ChatStreamEvent } from "@/lib/types";
import type { IrisBlock, IrisChatMessage, SavedChat } from "@/lib/iris/types";
import { mapResultCardToBlocks } from "@/lib/iris/adapter";
import { signedHeaders } from "@/lib/iris/session";
import { isRecord } from "@/lib/utils";

const list = (v: unknown) => (Array.isArray(v) ? v.filter(isRecord) : []);

function blocksOf(cards: unknown, labels: Record<string, string>): IrisBlock[] {
  return (list(cards) as unknown as ChatStreamEvent[]).flatMap((e): IrisBlock[] => {
    if (e.kind === "card") return mapResultCardToBlocks(e.card, labels);
    return e.kind === "statement" ? [{ type: "statement", walletAddress: e.walletAddress, period: e.period, format: e.format }] : [];
  });
}

/** Chats from the server, with the ones on this phone on top: those also hold what was said a second ago. */
export async function loadChats(walletAddress: string, here: SavedChat[], labels: Record<string, string>): Promise<SavedChat[]> {
  try {
    const res = await fetch("/api/chats", { method: "POST", headers: await signedHeaders(), body: JSON.stringify({ walletAddress }) });
    const body: unknown = await res.json();
    const kept = list(isRecord(body) ? body.chats : null).map((c): SavedChat => ({
      id: String(c.id),
      title: String(c.title),
      updatedAt: Number(c.updatedAt),
      messages: list(c.questions).flatMap((q): IrisChatMessage[] => {
        const blocks = blocksOf(q.cards, labels);
        const at = Number(q.at);
        const answer = String(q.answer) || (blocks.length ? "" : "I couldn't finish that answer.");
        return [
          { id: `${q.id}-q`, role: "user", text: String(q.question), timestamp: at },
          { id: `${q.id}-a`, role: "assistant", text: answer, ...(blocks.length > 0 && { blocks }), timestamp: at },
        ];
      }),
    }));
    const ids = new Set(here.map((c) => c.id));
    return [...here, ...kept.filter((c) => !ids.has(c.id))].sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return here;
  }
}

export async function deleteChats(walletAddress: string): Promise<boolean> {
  try {
    return (await fetch("/api/chats", { method: "DELETE", headers: await signedHeaders(), body: JSON.stringify({ walletAddress }) })).ok;
  } catch {
    return false;
  }
}
