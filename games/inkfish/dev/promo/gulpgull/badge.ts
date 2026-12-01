import laughing from '../devstory/art/dewy/laughing.png?url';
import { INK } from '../../../src/art/pen';
import { drawTextLine, type TextInk } from '../captions';
import { ASK } from './story';

/**
 * Comment test A: a small round badge with Dewy's laughing face (the fennec
 * fox who makes the games) beside the caption "what should it swallow
 * next?", at the top of the safe area while the next gull glides in.
 */

/** Where his face is in laughing.png (px): its middle and the crop's radius. */
const FACE = { x: 715, y: 370, r: 330 } as const;
export const BADGE = { x: 168, y: 318, r: 92 } as const;
const TEXT_X = 640;

export async function loadBadge(): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = laughing;
  await img.decode();
  return img;
}

export function drawAsk(ctx: CanvasRenderingContext2D, face: HTMLImageElement, alpha: number, ink: TextInk): void {
  if (alpha <= 0) return;
  const pop = 0.85 + 0.15 * Math.min(1, alpha * 1.2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(BADGE.x, BADGE.y);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.arc(0, 0, BADGE.r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, BADGE.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e9d9bd';
  ctx.fillRect(-BADGE.r, -BADGE.r, 2 * BADGE.r, 2 * BADGE.r);
  ctx.drawImage(face, FACE.x - FACE.r, FACE.y - FACE.r, 2 * FACE.r, 2 * FACE.r, -BADGE.r, -BADGE.r, 2 * BADGE.r, 2 * BADGE.r);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, BADGE.r + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ASK.text.split('\n').forEach((row, i) => drawTextLine(ctx, row, TEXT_X, ASK.y + i * ASK.size * 1.02, ASK.size, 700, alpha, ink));
}
