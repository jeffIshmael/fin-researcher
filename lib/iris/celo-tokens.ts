export type TopUpCurrency = "USDC" | "USDT" | "USDm";

export interface CeloTokenInfo {
  symbol: TopUpCurrency;
  address: string;
  decimals: number;
}

export const CELO_RPC_URL = "https://forno.celo.org";

export const CELO_TOPUP_TOKENS: Record<TopUpCurrency, CeloTokenInfo> = {
  USDC: {
    symbol: "USDC",
    address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
    decimals: 6,
  },
  USDT: {
    symbol: "USDT",
    address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
    decimals: 6,
  },
  USDm: {
    symbol: "USDm",
    address: "0x765DE816845861e75A25fCA122bb6898B8B1282a",
    decimals: 18,
  },
};

/**
 * Reads ERC-20 balanceOf(walletAddress) directly from Celo mainnet RPC.
 * Returns null if the RPC call fails.
 */
export async function fetchCeloTokenBalance(
  walletAddress: string,
  currency: TopUpCurrency,
): Promise<number | null> {
  if (!/^0x[0-9a-fA-F]{40}$/.test(walletAddress)) return null;
  const token = CELO_TOPUP_TOKENS[currency];
  const paddedAddress = walletAddress.slice(2).toLowerCase().padStart(64, "0");
  const data = `0x70a08231${paddedAddress}`;

  try {
    const res = await fetch(CELO_RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_call",
        params: [{ to: token.address, data }, "latest"],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string };
    if (!json.result || json.result === "0x") return 0;

    const raw = BigInt(json.result);
    const divisor = BigInt(10) ** BigInt(token.decimals);
    const whole = Number(raw / divisor);
    const frac = Number(raw % divisor) / Number(divisor);
    return whole + frac;
  } catch {
    return null;
  }
}

