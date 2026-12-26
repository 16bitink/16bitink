/** Words over the picture, in the game's own type: white, heavy, with a soft dark shadow. */
import { VIDEO } from './timing';

const FAMILY = 'Figtree';
export async function loadLettering(): Promise<void> {
  const got = await Promise.all([700, 800].map((w) => document.fonts.load(`${w} 100px ${FAMILY}`)));
  if (got.some((f) => f.length === 0)) throw new Error(`${FAMILY} did not load: is this machine online?`);
}
export function drawLine(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, alpha: number, weight: 700 | 800 = 800): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${FAMILY}, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#05042ee6';
  ctx.fillStyle = '#fff';
  // Twice: a wide soft shadow, then a close one that keeps the edges readable over bright water.
  for (const [blur, drop] of [[size * 0.45, size * 0.05], [size * 0.12, size * 0.03]] as const) {
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = drop;
    ctx.fillText(text, VIDEO.width / 2, y);
  }
  ctx.restore();
}
