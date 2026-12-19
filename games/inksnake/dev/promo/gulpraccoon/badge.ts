import { INK, PAPER } from '../../../src/art/palette';
import { CAPTION_FONT, drawTextLine } from '../captions';
import { VIDEO } from '../short';
import { BADGE, badgeAt } from './words';

/**
 * Comment test A: a small round badge with Dewy's laughing face (the fennec,
 * the game's creator; InkFish's dev-story busts) beside the question, in
 * the captions' hand. Loaded by URL so no asset typing is needed here.
 */
const DEWY_URL = new URL('../../../../inkfish/dev/promo/devstory/art/dewy/laughing.png', import.meta.url).href;
/** His face in laughing.png px: the circle the badge shows. */
const FACE = { x: 700, y: 335, r: 330 } as const;
const GAP = 22;

export async function loadDewyFace(): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = DEWY_URL;
  await img.decode().catch(() => {
    throw new Error(`gulpraccoon: Dewy's face did not load (${DEWY_URL})`);
  });
  return img;
}

function textWidth(ctx: CanvasRenderingContext2D, text: string, size: number): number {
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

/** The badge and its two lines beside it, centred as one block under the caption line, all inside x 60..1020. */
export function drawBadge(ctx: CanvasRenderingContext2D, face: HTMLImageElement, t: number): void {
  const k = badgeAt(t);
  if (k <= 0) return;
  const size = BADGE.size;
  const w = Math.max(...BADGE.lines.map((l) => textWidth(ctx, l, size)));
  const left = (VIDEO.width - (2 * BADGE.r + GAP + w)) / 2;
  const lineGap = size * 0.95;
  const c = { x: left + BADGE.r, y: BADGE.y + lineGap / 2 - size * 0.32 };
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.arc(0, 0, BADGE.r + 7, 0, Math.PI * 2);
  ctx.fillStyle = PAPER;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, BADGE.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f3e3c4';
  ctx.fillRect(-BADGE.r, -BADGE.r, 2 * BADGE.r, 2 * BADGE.r);
  const s = BADGE.r / FACE.r;
  ctx.drawImage(face, -FACE.x * s, -FACE.y * s, face.naturalWidth * s, face.naturalHeight * s);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, BADGE.r, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  BADGE.lines.forEach((line, i) => {
    const lw = textWidth(ctx, line, size);
    drawTextLine(ctx, line, left + 2 * BADGE.r + GAP + lw / 2, BADGE.y + i * lineGap, size, 700, Math.min(1, k));
  });
}

/** The block's extent, for the test: left and right edges, top and bottom (px). */
export function badgeBox(widthOf: (text: string) => number): { left: number; right: number; top: number; bottom: number } {
  const w = Math.max(...BADGE.lines.map(widthOf));
  const left = (VIDEO.width - (2 * BADGE.r + GAP + w)) / 2;
  const cy = BADGE.y + (BADGE.size * 0.95) / 2 - BADGE.size * 0.32;
  return { left, right: left + 2 * BADGE.r + GAP + w, top: Math.min(cy - BADGE.r - 7, BADGE.y - BADGE.size * 0.8), bottom: BADGE.y + BADGE.size * 0.95 + BADGE.size * 0.3 };
}
