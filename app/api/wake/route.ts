import { NextResponse } from "next/server";
import { agentAwake } from "@/lib/onfra/agent";

export const maxDuration = 60;

/** Called as soon as Iris opens. A sleeping agent needs about a minute, which is how long the introduction and sign-in take. */
export async function POST() {
  return NextResponse.json({ awake: await agentAwake() });
}
