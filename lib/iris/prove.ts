// Server only. Checks with Privy that whoever is asking really owns the wallet they name.
// In MiniPay there is nothing to check, as it offers no signatures. There a top-up proves it: see proxy.ts.
import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { errorMessage, isRecord } from "@/lib/utils";

const PRIVY = "https://api.privy.io";
const REMEMBER_MS = 10 * 60_000;

let keys: ReturnType<typeof createRemoteJWKSet> | null = null;
interface Person {
  at: number;
  wallets: Set<string>;
  email: string | null;
  signInWith: string | null;
}
const people = new Map<string, Person>();

async function personFor(user: string, appId: string, secret: string): Promise<Person> {
  const known = people.get(user);
  if (known && Date.now() - known.at < REMEMBER_MS) return known;
  const res = await fetch(`${PRIVY}/v1/users/${encodeURIComponent(user)}`, {
    headers: { authorization: `Basic ${Buffer.from(`${appId}:${secret}`).toString("base64")}`, "privy-app-id": appId },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Privy answered ${res.status}${res.status === 401 ? ": PRIVY_APP_SECRET is not right" : ""}`);
  const body: unknown = await res.json();
  const accounts = isRecord(body) && Array.isArray(body.linked_accounts) ? body.linked_accounts.filter(isRecord) : [];
  const google = accounts.find((a) => a.type === "google_oauth");
  const mail = accounts.find((a) => a.type === "email");
  const email = google?.email ?? mail?.address;
  const person: Person = {
    at: Date.now(),
    wallets: new Set(accounts.flatMap((a) => (/wallet/.test(String(a.type)) && typeof a.address === "string" ? [a.address.toLowerCase()] : []))),
    email: typeof email === "string" ? email.slice(0, 200) : null,
    signInWith: google ? "google" : mail ? "email" : "wallet",
  };
  if (people.size > 2000) people.clear();
  // A wallet made a moment ago may not be listed yet, so an empty list is not worth remembering.
  if (person.wallets.size > 0) people.set(user, person);
  return person;
}

/** Who is signed in, if Privy confirms that the wallet they name is theirs. Null otherwise, and always in MiniPay. */
export async function ownerOf(req: Request, wallet: string): Promise<Person | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();
  const secret = process.env.PRIVY_APP_SECRET?.trim();
  if (!token || !appId || !secret) return null;
  try {
    keys ??= createRemoteJWKSet(new URL(`${PRIVY}/v1/apps/${appId}/jwks.json`));
    const { payload } = await jwtVerify(token, keys, { algorithms: ["ES256"], issuer: "privy.io", audience: appId });
    const person = payload.sub ? await personFor(payload.sub, appId, secret) : null;
    return person?.wallets.has(wallet.toLowerCase()) ? person : null;
  } catch (e) {
    console.error("[sign-in] could not check who is asking:", errorMessage(e));
    return null;
  }
}

/** What the agent needs to know about who is asking. */
export async function visitor(req: Request, wallet: string) {
  const owner = await ownerOf(req, wallet);
  const secret = req.headers.get("cookie")?.match(/(?:^|;\s*)iris_device=([0-9a-f]{64})(?:;|$)/)?.[1];
  const app = req.headers.get("x-iris-app");
  return {
    proven: owner !== null,
    email: owner?.email ?? null,
    signInWith: owner?.signInWith ?? null,
    // Only a fingerprint leaves this server, so the database never holds the secret itself.
    device: secret ? createHash("sha256").update(secret).digest("hex") : null,
    app: app === "minipay" || app === "browser" ? app : null,
    from: (req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown").slice(0, 60),
  };
}
