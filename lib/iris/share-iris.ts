/** Draws the wallet's eye and its personality as a 1080 x 1350 picture. No amounts, addresses or names. */
export async function renderIrisPng(eye: SVGSVGElement, personality: string): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const copy = eye.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", "900");
  copy.setAttribute("height", "900");
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await picture.decode();
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";

  ctx.fillStyle = "#101010";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.drawImage(picture, 90, 80, 900, 900);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 92px ${family}`;
  ctx.fillText(personality, 90, 1130, 900);
  ctx.fillStyle = "#A9A5AD";
  ctx.font = `500 42px ${family}`;
  ctx.fillText("My money, drawn by Iris", 90, 1210, 900);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
