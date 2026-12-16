// The proof of who is signed in, sent with requests that use a person's balance. Empty in MiniPay, which has none.
let source: () => Promise<string | null> = async () => null;
export function setTokenSource(next: () => Promise<string | null>): void {
  source = next;
}
let app: "minipay" | "browser" = "browser";
export function setApp(next: typeof app): void {
  app = next;
}
export async function signedHeaders(): Promise<Record<string, string>> {
  const token = await source().catch(() => null);
  return { "content-type": "application/json", "x-iris-app": app, ...(token && { authorization: `Bearer ${token}` }) };
}
