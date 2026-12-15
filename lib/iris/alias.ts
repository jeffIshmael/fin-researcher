// MiniPay does not allow wallet addresses on screen, even shortened ones.
// Every address gets a stable, friendly name instead.

const FIRST = [
  "Amber", "Brave", "Bright", "Calm", "Clever", "Coral", "Cosmic", "Crisp", "Dusky", "Early", "Gentle", "Golden",
  "Happy", "Indigo", "Ivory", "Jolly", "Kind", "Lively", "Lucky", "Lunar", "Mellow", "Misty", "Noble", "Quick",
  "Quiet", "Rosy", "Silver", "Sunny", "Swift", "Velvet", "Warm", "Witty",
];
const SECOND = [
  "Acacia", "Baobab", "Cedar", "Comet", "Crane", "Dolphin", "Falcon", "Finch", "Gazelle", "Heron", "Ibis", "Jacaranda",
  "Kite", "Lark", "Lotus", "Mango", "Maple", "Marlin", "Meadow", "Oriole", "Otter", "Papaya", "Pebble", "Plover",
  "River", "Robin", "Sparrow", "Starling", "Swallow", "Tamarind", "Turaco", "Willow",
];

export function aliasFor(address: string): string {
  let h = 2166136261;
  for (const ch of address.toLowerCase()) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `${FIRST[h % FIRST.length]} ${SECOND[(h >>> 9) % SECOND.length]}`;
}

export function nameFor(address: string, labels: Record<string, string>): string {
  return labels[address.toLowerCase()] ?? aliasFor(address);
}

/**
 * Swaps raw addresses and hashes in an answer for names, and hides one that is still being typed out.
 */
export function humanizeAddresses(text: string, labels: Record<string, string>, own: string): string {
  return text
    .replace(/`?0x[0-9a-fA-F]{64}`?/g, "that transaction")
    .replace(/`?(0x[0-9a-fA-F]{40})(?![0-9a-fA-F])`?/g, (_, a: string) =>
      own && a.toLowerCase() === own.toLowerCase() ? "your wallet" : nameFor(a, labels),
    )
    .replace(/`?0x[0-9a-fA-F]{2,}(?:…|\.{3})[0-9a-fA-F]{2,}`?/g, "that wallet")
    .replace(/`?0x[0-9a-fA-F]*$/, "");
}
