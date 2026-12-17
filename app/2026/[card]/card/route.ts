import { unpackCard } from "@/lib/iris/recap/card";
import { cardImage } from "@/lib/iris/recap/card-image";

/** The card as a picture to keep or send. `?save` makes the browser download it. */
export async function GET(req: Request, { params }: { params: Promise<{ card: string }> }) {
  const card = unpackCard((await params).card);
  if (!card) return new Response("There is no such card.", { status: 404 });
  const save = new URL(req.url).searchParams.has("save");
  return cardImage(card, "portrait", {
    "cache-control": "public, max-age=86400",
    ...(save && { "content-disposition": 'attachment; filename="my-2026-with-iris.png"' }),
  });
}
