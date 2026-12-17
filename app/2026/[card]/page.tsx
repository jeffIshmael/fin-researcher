import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { unpackCard } from "@/lib/iris/recap/card";

type Props = { params: Promise<{ card: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = unpackCard((await params).card);
  const title = card?.personality ? `My 2026 in money: ${card.personality}` : "My 2026 in money";
  // Ready-made pictures, one for each personality. X gives up on a picture that still has to be drawn.
  const picture = { url: `/2026-cards/${card?.personality?.toLowerCase().replaceAll(" ", "-") ?? "2026"}.png`, width: 1200, height: 630, alt: title };
  const description = "A year of money on Celo, seen by Iris. See yours.";
  return { title, description, robots: { index: false }, openGraph: { title, description, images: [picture] }, twitter: { card: "summary_large_image", title, description, images: [picture] } };
}

async function Card({ params }: Props) {
  const raw = (await params).card;
  const card = unpackCard(raw);
  if (!card) notFound();
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/2026/${raw}/card`} alt={`My 2026 in money. ${card.personality ?? ""}. ${card.payments} payments on ${card.activeDays} days.`} width={1080} height={1350} className="h-auto w-full rounded-[24px]" />;
}

/** Where a shared recap leads: the card, and a way to see your own. */
export default function SharedRecap({ params }: Props) {
  return (
    <main className="mx-auto flex min-h-full max-w-[430px] flex-col justify-center px-5 py-8">
      <Suspense fallback={<div className="aspect-[4/5] w-full rounded-[24px] bg-surface" />}>
        <Card params={params} />
      </Suspense>
      <Link href="/" className="mt-5 flex h-14 items-center justify-center rounded-full bg-accent type-body font-semibold text-on-accent">
        See your own 2026
      </Link>
      <p className="mt-3 text-center type-small text-text-muted">Iris is your personal financial agent on Celo.</p>
    </main>
  );
}
