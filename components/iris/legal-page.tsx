import Link from "next/link";
import { LegalText, legalTitle } from "@/components/iris/legal";

/** The same text at an address of its own, for app listings and for people who are not signed in. */
export function LegalPage({ id }: { id: "terms" | "privacy" }) {
  const other = id === "terms" ? "privacy" : "terms";
  return (
    <main className="mx-auto max-w-[640px] px-5 pb-16 pt-6">
      <Link href="/" className="inline-flex min-h-11 items-center type-body font-semibold text-accent">
        Back to Iris
      </Link>
      <h1 className="type-display mb-3 mt-4 text-text">{legalTitle(id)}</h1>
      <LegalText id={id} />
      <Link href={`/${other}`} className="mt-8 inline-flex min-h-11 items-center type-body font-semibold text-accent">
        Read the {legalTitle(other)}
      </Link>
    </main>
  );
}
