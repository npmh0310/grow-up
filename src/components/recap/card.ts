import type { YearStats } from "./yearStats";

export const cardNumbers = (stats: YearStats): [number, string][] => [
  [stats.activeDays, "ngày có tiến bộ"],
  [stats.streak?.days ?? 0, "lần liền, chuỗi dài nhất"],
  [stats.tasks, "việc đã xong"],
  [stats.life.length, "điều trong 100 điều"],
];

const load = (src: string) => new Promise<HTMLImageElement | null>((resolve) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = src;
});

/** Draws the 1080×1350 card. Numbers only: titles of goals can be private. */
export async function drawCard(canvas: HTMLCanvasElement, stats: YearStats): Promise<Blob | null> {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const family = getComputedStyle(document.body).fontFamily;
  const [cat] = await Promise.all([load("/brand/grow-up-symbol.webp"), document.fonts?.load(`700 100px ${family}`)]);
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 700) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  ctx.fillStyle = "#05555c";
  ctx.fillRect(0, 0, 1080, 1350);
  // Two hills under the numbers, like the page header.
  for (const [color, top, bend] of [["#0b6166", 1010, -150], ["#0f6d70", 1130, 120]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.bezierCurveTo(360, top + bend, 720, top - bend, 1080, top);
    ctx.lineTo(1080, 1350);
    ctx.lineTo(0, 1350);
    ctx.fill();
  }
  text("Năm của tôi", 90, 170, 52, "#d5eae7", 600);
  text(String(stats.year), 82, 370, 220, "#ffb347", 800);
  if (cat) ctx.drawImage(cat, 750, 130, 240, 240);
  cardNumbers(stats).forEach(([value, label], i) => {
    const x = 90 + (i % 2) * 470, y = 620 + Math.floor(i / 2) * 260;
    text(String(value), x, y, 130, "#ffffff", 800);
    text(label, x, y + 58, 36, "#d5eae7", 600);
  });
  text("grow up", 90, 1260, 48, "#ffffff", 800);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
