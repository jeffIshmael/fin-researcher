import { NextResponse, type NextRequest } from "next/server";

/**
 * Gives each browser a secret of its own, which scripts on the page cannot read. MiniPay cannot prove who owns a wallet,
 * so a top-up ties the wallet to this secret, and money that was added can only be used where it is known.
 */
export function proxy(req: NextRequest) {
  const res = NextResponse.next();
  const now = req.cookies.get("iris_device")?.value;
  const value = now && /^[0-9a-f]{64}$/.test(now) ? now : Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  // Set again on each visit, so it only runs out after more than a year away.
  res.cookies.set("iris_device", value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 400 * 24 * 3600 });
  return res;
}

export const config = { matcher: "/" };
