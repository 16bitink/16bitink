import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT } from '../captions';

/**
 * The series tag, "FANG · MEAL 3/10": a small inked pill in the top-left
 * corner, just inside the area Shorts leaves clear (below y ≈ 270), above
 * the captions (their first line sits at y ≥ 440) and far from the meal.
 * In the captions' handwriting font, big enough to read on a phone.
 */

export const SEASON_MEALS = 10;
export const TAG_FONT_SIZE = 46;
/** The pill's box, screen px; its width follows the text. */
export const TAG_BOX = { x: 52, y: 288, h: 62, pad: 24 } as const;
const PILL = 'rgba(5,9,26,0.78)';
const RIM = 'rgba(223,232,255,0.55)';

export const tagText = (meal: number, of = SEASON_MEALS): string => `FANG · MEAL ${meal}/${of}`;

/** Draws the tag; returns its box (for checks). */
export function drawSeriesTag(
  ctx: CanvasRenderingContext2D, meal: number, alpha = 1, of = SEASON_MEALS,
): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
  const text = tagText(meal, of);
  ctx.save();
  ctx.font = `700 ${TAG_FONT_SIZE}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width + 2 * TAG_BOX.pad;
  const { x, y, h } = TAG_BOX;
  if (alpha > 0) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fillStyle = PILL;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = RIM;
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + TAG_BOX.pad, y + h / 2 + 3);
  }
  ctx.restore();
  return { x, y, w, h };
}
