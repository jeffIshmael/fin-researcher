/** One colour per token, the same on every page. */
const COLORS: Record<string, string> = { USDT: "#7FDDB2", USDC: "#8FBEF7", USDm: "#62D3D9", CELO: "#F3F55B", USAT: "#F08C8C" };
const LOGOS = new Set(["USDT", "USDC", "USDm", "USAT", "CELO"]);
export const tokenLogo = (token: string): string | null => (LOGOS.has(token) ? `/images/tokens/${token.toLowerCase()}.webp` : null);
export const tokenColor = (token: string) => COLORS[token] ?? "#F5AFC9";
export const formatAmount = (amount: number, token: string) =>
  `${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: amount < 1 ? 4 : 2 })} ${token}`;
