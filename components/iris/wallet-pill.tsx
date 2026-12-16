import { shortAddress } from "@/lib/iris/alias";
import { IconCopy } from "@/components/iris/icons";

/** The signed-in wallet, with a copy button. Browsers only: MiniPay does not allow addresses on screen. */
export function WalletPill({ address, onCopy }: { address: string; onCopy: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="type-headline tabular-nums text-text">{shortAddress(address)}</span>
      <button
        type="button"
        onClick={onCopy}
        aria-label="Copy my wallet address"
        className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-text-muted"
      >
        <IconCopy className="h-5 w-5" />
      </button>
    </div>
  );
}
