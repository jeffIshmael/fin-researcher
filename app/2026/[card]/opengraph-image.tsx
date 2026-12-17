import { unpackCard } from "@/lib/iris/recap/card";
import { cardImage } from "@/lib/iris/recap/card-image";

export const alt = "My 2026 in money, seen by Iris";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** What WhatsApp, X and Telegram show under the link. */
export default async function Image({ params }: { params: Promise<{ card: string }> }) {
  const card = unpackCard((await params).card) ?? { personality: null, payments: 0, activeDays: 0, month: null, token: null, levels: Array<number>(12).fill(5), amounts: null };
  return cardImage(card, "wide");
}
