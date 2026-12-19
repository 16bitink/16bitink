import { PAPER } from '../../../src/art/pen';
import { drawTextLine, type TextInk } from '../captions';
import { CAPTION_FONT } from '../captions';
import { VIDEO, window01 } from '../short';

/**
 * The series' captions: lower case meme lines, one at a time, inside the
 * safe area under the tag. Unlike the gulp shorts' captions they never wrap
 * round the loop point: the next-meal card ends the loop and cuts to frame 1,
 * where "fits or not?" is already up.
 */
export interface Caption {
  readonly text: string;
  /** Baseline of the first line. */
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

export const CAPTION_FADE = 0.22;
export const CAPTION_LINE = 1.0;
/** The widest a line may be; longer lines are drawn smaller. */
export const CAPTION_MAX_WIDTH = VIDEO.width - 140;
export const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };

/** Frame 1's question: up at full strength on the first frame, gone before the fight. */
export const fitsOrNot = (to = 1.3): Caption => ({ text: 'fits or not?', y: 450, size: 120, from: -CAPTION_FADE, to });

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

/** Draws a caption (a "\n" breaks a line), each line shrunk to fit the width. */
export function drawCaption(ctx: CanvasRenderingContext2D, c: Caption, t: number): void {
  const alpha = captionAlpha(c, t);
  if (alpha <= 0) return;
  c.text.split('\n').forEach((row, i) => {
    ctx.save();
    ctx.font = `700 ${c.size}px ${CAPTION_FONT}`;
    const w = ctx.measureText(row).width;
    ctx.restore();
    const size = w > CAPTION_MAX_WIDTH ? Math.floor((c.size * CAPTION_MAX_WIDTH) / w) : c.size;
    drawTextLine(ctx, row, VIDEO.width / 2, c.y + i * c.size * CAPTION_LINE, size, 700, alpha, PAPER_ON_INK);
  });
}
