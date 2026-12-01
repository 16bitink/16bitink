import { RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { pathAt } from '../gulphen/path';
import { shakeAt as capyShake, toScreen, type View } from '../gulpcapy/camera';
import { groundAt, viewAt } from './camera';
import { renderGulpPiranhaAudio } from './audio';
import { drawGround, type Ground, paintGround } from './ground';
import { bakeFish, drawAlarm, drawChomp, drawDrops, drawFish, drawJawsOver, drawWater, type FishCast } from './piranhaDraw';
import { bakeSnake, drawSnake, type SnakeCast } from './snake';
import { CHOMP_AT, fishAt, headU, jawsOverAt, LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, scoreAt, SCORE_TEXT } from './words';

/** Draws the green anaconda and the red-bellied piranha short (story.ts has the beats). */

interface Cast {
  readonly ground: Ground;
  readonly snake: SnakeCast;
  readonly fish: FishCast;
}

/** The series' shake, and a jolt when it bites. */
function shakeAt(t: number): { x: number; y: number } {
  const base = capyShake(t);
  const s = t - CHOMP_AT;
  if (s < 0 || s > 0.3) return base;
  const amp = 14 * (1 - s / 0.3) ** 2;
  return { x: base.x + amp * Math.sin(s * 120), y: base.y + amp * 0.7 * Math.cos(s * 150) };
}

function drawWords(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const head = toScreen(view, pathAt(headU(t)));
  const score = scoreAt(t);
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.max(220, head.x + 120), head.y - 160 - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const fish = fishAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawGround(ctx, cast.ground, groundAt(t));
  // Under the water, the next one swims below the snake; held up in its jaws, the first is in its mouth.
  if (fish && fish.under > 0.5) drawFish(ctx, cast.fish, fish, boil, view);
  if (fish && fish.under <= 0.5) drawWater(ctx, fish, t, view);
  drawSnake(ctx, cast.snake, t, boil, view, () => {
    if (fish && fish.under <= 0.5) drawFish(ctx, cast.fish, fish, boil, view);
  });
  if (fish) drawJawsOver(ctx, cast.fish, fish, view, jawsOverAt(t));
  drawDrops(ctx, cast.fish, t, boil, view);
  drawChomp(ctx, t, fish, view);
  drawAlarm(ctx, t, fish, view);
  ctx.restore();
  drawWords(ctx, t, view);
}

export function createGulpPiranha(ctx: CanvasRenderingContext2D): Short {
  const cast: Cast = { ground: paintGround(), snake: bakeSnake(), fish: bakeFish() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpPiranhaAudio };
}
