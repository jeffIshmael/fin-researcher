import { makeStatement, readStatementLink } from "@/lib/iris/statement";
import { errorMessage } from "@/lib/utils";

export const maxDuration = 60;

const say = (message: string, status: number) => new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

/** A plain link to a statement, for places such as MiniPay where a page cannot save a file by itself. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const order = readStatementLink((await params).token);
  if (!order) return say("This link has expired or isn't complete. Make the statement again in Iris.", 404);
  try {
    return await makeStatement(order);
  } catch (e) {
    console.error("[statement] link failed:", errorMessage(e));
    return say("I couldn't make it just now. Try again in a moment.", 502);
  }
}
