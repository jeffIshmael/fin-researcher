import { NextResponse } from "next/server";
import { makeStatement, readOrder, statementLink } from "@/lib/iris/statement";
import { errorMessage, isRecord } from "@/lib/utils";

export const maxDuration = 60;

/** Makes the file and hands it straight back, with a link that can make it again for a day. Nothing is stored. */
export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);
  const order = isRecord(raw) ? readOrder(raw) : null;
  if (!order) return NextResponse.json({ error: "Expected a wallet and a period." }, { status: 400 });
  try {
    const res = await makeStatement(order);
    res.headers.set("x-link", statementLink(order));
    return res;
  } catch (e) {
    console.error("[statement] failed:", errorMessage(e));
    return NextResponse.json({ error: "The explorer did not answer." }, { status: 502 });
  }
}
