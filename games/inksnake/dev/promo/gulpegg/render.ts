import { RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { pathAt } from '../gulphen/path';
import { renderGulpEggAudio } from './audio';
import { drawBadge, loadDewyFace } from './badge';
import { groundAt, shakeAt, toScreen, type View, viewAt } from './camera';
import { bakeEggs, drawCrack, drawEgg, drawEggShadow, drawShell, type EggCast } from './eggDraw';
import { drawYard, LOAM_UNDER, paintYard, type Yard } from './ground';
import { bakeSnake, drawSnake, type SnakeCast } from './snake';
import { headU, LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, scoreAt, SCORE_TEXT } from './words';

/** Draws the egg-eater and guineafowl egg short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly snake: SnakeCast;
  readonly eggs: EggCast;
  readonly dewy: HTMLImageElement;
}

function drawWords(ctx: CanvasRenderingContext2D, cast: Cast, t: number, view: View): void {
  const head = toScreen(view, pathAt(headU(t)));
  const score = scoreAt(t);
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.min(880, Math.max(200, head.x + 40)), head.y - 220 - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawBadge(ctx, cast.dewy, t);
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Dusk pooled at the frame's edges, so the middle, where the egg is, reads brightest. */
function drawDusk(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(30,20,12,0)');
  g.addColorStop(0.6, 'rgba(30,20,12,0.3)');
  g.addColorStop(1, 'rgba(22,14,8,0.65)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = LOAM_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  drawDusk(ctx);
  drawEggShadow(ctx, t, view);
  drawShell(ctx, cast.eggs, t, boil, view, false);
  drawSnake(ctx, cast.snake, t, boil, view, () => drawEgg(ctx, cast.eggs, t, boil, view));
  drawShell(ctx, cast.eggs, t, boil, view, true);
  drawCrack(ctx, t, view);
  ctx.restore();
  drawWords(ctx, cast, t, view);
}

export async function createGulpEgg(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(), snake: bakeSnake(), eggs: bakeEggs(), dewy: await loadDewyFace() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpEggAudio };
}
