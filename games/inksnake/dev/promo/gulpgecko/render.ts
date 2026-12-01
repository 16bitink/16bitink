import { RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpGeckoAudio } from './audio';
import { type Backdrop, bakeBackdrop, drawBackdrop } from './backdrop';
import { bakeBranch, type Branch, clipToBranch, drawBranch } from './branch';
import { shakeAt, toScreen, type View, viewAt } from './camera';
import { drawAlarm, drawGeckoBack, drawGeckoNear, drawGeckoShadow } from './geckoDraw';
import { geckoAt } from './geckoPose';
import { pathAt } from './path';
import { bakeSnake, drawSnake, type SnakeCast } from './snake';
import { headU, LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, scoreAt, SCORE_TEXT } from './words';

/** Draws the paradise flying snake and the tokay gecko short (story.ts has the beats). */

interface Cast {
  readonly backdrop: Backdrop;
  readonly branch: Branch;
  readonly snake: SnakeCast;
}

function drawWords(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const head = toScreen(view, pathAt(headU(t)));
  const score = scoreAt(t);
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.max(220, Math.min(860, head.x + 60)), head.y - 170 - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const gecko = geckoAt(t);
  ctx.save();
  ctx.fillStyle = '#0c1612';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.translate(shake.x, shake.y);
  drawBackdrop(ctx, cast.backdrop, t);
  drawBranch(ctx, cast.branch, view);
  if (gecko) {
    ctx.save();
    clipToBranch(ctx, view);
    drawGeckoShadow(ctx, gecko, view);
    ctx.restore();
  }
  drawSnake(ctx, cast.snake, t, boil, view, () => clipToBranch(ctx, view), () => {
    if (gecko) drawGeckoBack(ctx, gecko, boil, view);
  });
  if (gecko) drawGeckoNear(ctx, gecko, boil, view, t);
  drawAlarm(ctx, t, gecko, view);
  ctx.restore();
  drawWords(ctx, t, view);
}

export async function createGulpGecko(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { backdrop: bakeBackdrop(), branch: bakeBranch(), snake: bakeSnake() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpGeckoAudio };
}
