// One moment as a picture, 1080 x 1920, drawn by the same code as the story itself. Never holds an address or a name.
import { drawScene, loadLogo, LOOK, sceneOf, type MomentId } from "@/lib/iris/recap/eye";
import type { Tones } from "@/lib/iris/recap/story";
import type { YearReview } from "@/lib/wallet-data/insights";

const W = 1080;
const H = 1920;

export async function momentImage(review: YearReview, id: MomentId, text: string, tones: Tones = []): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const { bg, ink } = LOOK[id];
  const scene = sceneOf(id, review);
  // The fees moment has its words on top in the story. In a picture the words always come last.
  if (id === "fees") scene.camera = [0.5, 0.36, 0.36];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  drawScene(ctx, scene, W, H, family, await loadLogo(scene.logo));

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = ink;
  const size = text.length > 70 ? 84 : 98;
  ctx.font = `800 ${size}px ${family}`;
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && ctx.measureText(next).width <= W - 168) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  const step = size * 1.12;
  const colours = [...tones];
  lines.forEach((line, i) => {
    let x = 84;
    for (const word of line.split(" ")) {
      const tone = colours[0]?.[0] === word ? colours.shift() : undefined;
      ctx.fillStyle = tone?.[1] ?? ink;
      ctx.fillText(word, x, H - 250 - (lines.length - 1 - i) * step);
      x += ctx.measureText(`${word} `).width;
    }
  });
  ctx.fillStyle = ink;

  ctx.font = `800 52px ${family}`;
  ctx.fillText("Iris", 84, H - 110);
  const after = 84 + ctx.measureText("Iris").width + 24;
  ctx.globalAlpha = 0.75;
  ctx.font = `500 40px ${family}`;
  ctx.fillText(`My ${review.year} money recap, on Celo`, after, H - 110);
  ctx.globalAlpha = 1;
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
