// How a wallet is written on screen.
// Browsers show a shortened address. MiniPay does not allow addresses on screen, even shortened ones, so there it is
// "Contact" with a number that always belongs to the same wallet.
import { isMiniPay } from "@/lib/iris/minipay";

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function contactFor(address: string): string {
  let h = 2166136261;
  for (const ch of address.toLowerCase()) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `Contact ${1000 + (h % 9000)}`;
}

export function aliasFor(address: string): string {
  return isMiniPay() ? contactFor(address) : shortAddress(address);
}

export function nameFor(address: string, labels: Record<string, string>): string {
  return labels[address.toLowerCase()] ?? aliasFor(address);
}

/** Tidies raw addresses and hashes in an answer, and hides one that is still being typed out. */
export function humanizeAddresses(text: string, labels: Record<string, string>, own: string): string {
  return text
    .replace(/\*\*|__/g, "")
    .replace(/`?0x[0-9a-fA-F]{64}`?/g, "that transaction")
    .replace(/`?0x[0-9a-fA-F]{2,}(?:…|\.{3})[0-9a-fA-F]{2,}`?/g, "that wallet")
    .replace(/`?0x(?:[0-9a-fA-F]{0,39}|[0-9a-fA-F]{41,63})$/, "")
    .replace(/`?(0x[0-9a-fA-F]{40})(?![0-9a-fA-F])`?/g, (_, a: string) =>
      own && a.toLowerCase() === own.toLowerCase() ? "your wallet" : nameFor(a, labels),
    );
}
