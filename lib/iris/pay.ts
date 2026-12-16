// Pays for a top-up from the person's own wallet. They approve every payment there; Iris can never take money by itself.
import { CELO_RPC_URL, CELO_TOPUP_TOKENS, type TopUpCurrency } from "@/lib/iris/celo-tokens";

export interface WalletProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

/** What the server needs to check a payment: the transaction, or a signature it can settle. */
export type PaymentOrder =
  | { hash: string }
  | { token: TopUpCurrency; signature: string; authorization: { from: string; to: string; value: string; validAfter: string; validBefore: string; nonce: string } };

/** A problem with a message people can read. Nothing was taken. */
export class PaymentProblem extends Error {}

/** MiniPay takes its network fee in the same stablecoin. USDT and USDC need a helper address for that. */
const FEE_IN: Record<TopUpCurrency, string> = {
  USDT: "0x0e2a3e05bc9a16f5292a6170456a710cb89c6f72",
  USDC: "0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B",
  USDm: "0x765DE816845861e75A25fCA122bb6898B8B1282a",
};
/** What each token calls itself when it checks a signature. USDm cannot be paid by signature. */
const SIGNS_AS: Partial<Record<TopUpCurrency, { name: string; version: string }>> = {
  USDT: { name: "Tether USD", version: "1" },
  USDC: { name: "USDC", version: "2" },
};

/** "1.5" with 6 decimals becomes 1500000, without the rounding errors of ordinary numbers. */
export function toUnits(amount: number, decimals: number): bigint {
  const [whole, part = ""] = amount.toFixed(2).split(".");
  return BigInt(whole + part.padEnd(decimals, "0"));
}

function problemFrom(e: unknown): PaymentProblem {
  if (e instanceof PaymentProblem) return e;
  const code = e && typeof e === "object" && "code" in e ? e.code : undefined;
  const message = e instanceof Error ? e.message : "";
  if (code === 4001 || /reject|denied|cancel|exited/i.test(message)) return new PaymentProblem("You cancelled, so nothing was taken.");
  if (/insufficient|exceeds balance/i.test(message)) return new PaymentProblem("There isn't enough in your wallet for the amount and its network fee.");
  console.error("Iris: the wallet could not pay:", e);
  return new PaymentProblem("Your wallet couldn't send that payment. Nothing was taken. Please try again.");
}

async function hasCelo(address: string): Promise<boolean> {
  try {
    const res = await fetch(CELO_RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [address, "latest"] }),
    });
    const { result } = (await res.json()) as { result?: string };
    return !result || BigInt(result) > BigInt(0);
  } catch {
    return true; // Not sure, so let the wallet decide.
  }
}

export async function pay(o: { provider: WalletProvider; from: string; to: string; currency: TopUpCurrency; usd: number; inMiniPay: boolean; canSign: boolean; mark?: string }): Promise<PaymentOrder> {
  const token = CELO_TOPUP_TOKENS[o.currency];
  const value = toUnits(o.usd, token.decimals);
  const signsAs = SIGNS_AS[o.currency];
  try {
    if (!o.inMiniPay && o.canSign && signsAs) {
      const now = Math.floor(Date.now() / 1000);
      const nonce = `0x${Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("")}`;
      const authorization = { from: o.from, to: o.to, value: value.toString(), validAfter: "0", validBefore: String(now + 900), nonce };
      const field = (name: string, type: string) => ({ name, type });
      const request = {
        domain: { ...signsAs, chainId: 42220, verifyingContract: token.address },
        primaryType: "TransferWithAuthorization",
        types: {
          EIP712Domain: [field("name", "string"), field("version", "string"), field("chainId", "uint256"), field("verifyingContract", "address")],
          TransferWithAuthorization: [field("from", "address"), field("to", "address"), field("value", "uint256"), field("validAfter", "uint256"), field("validBefore", "uint256"), field("nonce", "bytes32")],
        },
        message: authorization,
      };
      const signature = await o.provider.request({ method: "eth_signTypedData_v4", params: [o.from, JSON.stringify(request)] });
      if (typeof signature !== "string") throw new Error("No signature came back");
      return { token: o.currency, signature, authorization };
    }

    if (!o.inMiniPay && !(await hasCelo(o.from))) {
      throw new PaymentProblem(o.canSign ? `Paying with ${o.currency} needs a little CELO for the network fee. USDT and USDC don't.` : "Your wallet needs a little CELO for the network fee.");
    }
    // The mark goes after the payment itself, where tokens ignore it.
    const data = `0xa9059cbb${o.to.slice(2).toLowerCase().padStart(64, "0")}${value.toString(16).padStart(64, "0")}${/^[0-9a-f]{32}$/.test(o.mark ?? "") ? o.mark : ""}`;
    const hash = await o.provider.request({
      method: "eth_sendTransaction",
      params: [{ from: o.from, to: token.address, value: "0x0", data, ...(o.inMiniPay && { feeCurrency: FEE_IN[o.currency] }) }],
    });
    if (typeof hash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Error("No transaction came back");
    return { hash };
  } catch (e) {
    throw problemFrom(e);
  }
}
