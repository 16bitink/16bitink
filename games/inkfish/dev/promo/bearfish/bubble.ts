import { INK, PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine } from '../captions';
import { BUBBLE_BOX, CREDIT, W, type BubbleNow } from './story';

/**
 * Speech bubbles: every voiced line is also written, because most people watch with the sound off.
 * Paper bubble with an ink rim at the top of the frame (y 352 down), a tail pointing at whoever speaks,
 * the whole line written at once, the word being said marked in red. CAPS words (the punchlines) are drawn larger.
 */

export type Measure = (text: string, size: number) => number;

export interface BubbleLayout {
  readonly rows: readonly (readonly { readonly index: number; readonly text: string; readonly x: number; readonly size: number }[])[];
  readonly box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
}

const SHOUT = 1.14;
/** The word being said now. */
const SAYING = '#d2401c';
const sizeOf = (text: string): number => (/[A-Z]{3,}/.test(text) ? BUBBLE_BOX.size * SHOUT : BUBBLE_BOX.size);

/** Wraps the words into rows that fit BUBBLE_BOX.maxWidth and centres the bubble on the frame. Pure, so the tests can check it. */
export function layoutBubble(words: readonly string[], measure: Measure): BubbleLayout {
  const space = measure(' ', BUBBLE_BOX.size);
  const inner = BUBBLE_BOX.maxWidth - 2 * BUBBLE_BOX.padX;
  const rows: { index: number; text: string; width: number; size: number }[][] = [[]];
  let used = 0;
  words.forEach((text, index) => {
    const size = sizeOf(text);
    const width = measure(text, size);
    const row = rows[rows.length - 1]!;
    if (row.length > 0 && used + space + width > inner) {
      rows.push([{ index, text, width, size }]);
      used = width;
    } else {
      used += (row.length > 0 ? space : 0) + width;
      row.push({ index, text, width, size });
    }
  });
  const widths = rows.map((r) => r.reduce((s, x) => s + x.width, 0) + space * (r.length - 1));
  const w = Math.max(...widths) + 2 * BUBBLE_BOX.padX;
  const h = rows.length * BUBBLE_BOX.lineH + 2 * BUBBLE_BOX.padY;
  const box = { x: W / 2 - w / 2, y: BUBBLE_BOX.top, w, h };
  return {
    box,
    rows: rows.map((r, i) => {
      let x = W / 2 - widths[i]! / 2;
      return r.map((word) => {
        const placed = { index: word.index, text: word.text, x: x + word.width / 2, size: word.size };
        x += word.width + space;
        return placed;
      });
    }),
  };
}

export const canvasMeasure = (ctx: CanvasRenderingContext2D): Measure => (text, size) => {
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  return ctx.measureText(text).width;
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws the bubble now showing, its tail towards `speaker` (a point on screen). */
export function drawBubble(ctx: CanvasRenderingContext2D, now: BubbleNow | null, speaker: { readonly x: number; readonly y: number }): void {
  if (!now || now.alpha <= 0) return;
  const layout = layoutBubble(now.words, canvasMeasure(ctx));
  const { x, y, w, h } = layout.box;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const fish = now.speaker === 'fish';
  ctx.save();
  ctx.globalAlpha = now.alpha;
  ctx.translate(cx, cy);
  ctx.scale(now.scale, now.scale);
  ctx.translate(-cx, -cy);
  // tail: from the bubble's bottom edge towards the speaker, stopping short of them
  const baseX = Math.max(x + 90, Math.min(x + w - 90, speaker.x));
  const dx = speaker.x - baseX;
  const dy = speaker.y - (y + h);
  const len = Math.hypot(dx, dy);
  const reach = Math.min(300, len * 0.6);
  const tipX = baseX + (dx / len) * reach;
  const tipY = y + h + (dy / len) * reach;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.fillStyle = fish ? '#fff6d6' : PAPER;
  ctx.beginPath();
  ctx.moveTo(baseX - 34, y + h - 4);
  ctx.quadraticCurveTo(baseX - 6, y + h + reach * 0.4, tipX, tipY);
  ctx.quadraticCurveTo(baseX + 10, y + h + reach * 0.35, baseX + 34, y + h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, x, y, w, h, 46);
  ctx.fill();
  ctx.stroke();
  // cover the tail's join with the bubble's fill
  ctx.fillRect(baseX - 30, y + h - 8, 60, 7);
  ctx.restore();
  layout.rows.forEach((row, r) => {
    const baseY = y + BUBBLE_BOX.padY + (r + 0.78) * BUBBLE_BOX.lineH;
    for (const word of row) {
      const k = now.scale;
      const wx = cx + (word.x - cx) * k;
      const wy = cy + (baseY - cy) * k;
      const said = word.index === now.current;
      const halo = fish ? '#fff6d6' : PAPER;
      const fill = said ? SAYING : fish ? '#7a3d00' : INK;
      drawTextLine(ctx, word.text, wx, wy, word.size * k * (said ? 1.06 : 1), 700, now.alpha, { fill, halo });
    }
  });
}

export function drawCredit(ctx: CanvasRenderingContext2D, alpha: number): void {
  if (alpha <= 0) return;
  drawTextLine(ctx, CREDIT.text, CREDIT.x, CREDIT.y, CREDIT.size, 700, alpha, { fill: PAPER, halo: '#2a1f12' });
}
