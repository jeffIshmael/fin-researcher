// MiniPay injects window.ethereum and sets isMiniPay. The user is already connected there,
// so Iris must never show a connect button or ask for a signature.

interface InjectedProvider {
  isMiniPay?: boolean;
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

export const MINIPAY_ADD_CASH_URL = "https://link.minipay.xyz/add_cash?tokens=USDT,USDC,USDm";

export function getInjectedWallet(): InjectedProvider | null {
  if (typeof window === "undefined") return null;
  const eth = (window as unknown as { ethereum?: InjectedProvider }).ethereum;
  return eth && typeof eth.request === "function" ? eth : null;
}

export function isMiniPay(): boolean {
  return getInjectedWallet()?.isMiniPay === true;
}

/** Resolves as soon as MiniPay is found. Waits briefly because a webview can inject late. */
export async function detectMiniPay(waitMs = 400): Promise<boolean> {
  const started = Date.now();
  while (!isMiniPay()) {
    // Another wallet is already injected, so this is an ordinary browser.
    if (getInjectedWallet() || Date.now() - started >= waitMs) return false;
    await new Promise((r) => setTimeout(r, 50));
  }
  return true;
}

export async function getMiniPayAddress(): Promise<string | null> {
  const provider = getInjectedWallet();
  if (!provider) return null;
  const accounts = await provider.request({ method: "eth_requestAccounts", params: [] });
  const first = Array.isArray(accounts) ? accounts[0] : null;
  return typeof first === "string" && ADDRESS.test(first) ? first : null;
}
