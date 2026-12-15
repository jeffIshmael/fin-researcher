import { aliasFor } from "@/lib/iris/alias";

/** Who is signed in. Shows a name, never the wallet address: MiniPay does not allow addresses on screen. */
export function WalletPill({ address, displayName }: { address: string; displayName?: string }) {
  const name = displayName || (address ? aliasFor(address) : "Guest");
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent type-small font-bold text-on-accent"
      >
        {name.charAt(0).toUpperCase()}
      </span>
      <span className="type-headline truncate text-text">{name}</span>
    </span>
  );
}
