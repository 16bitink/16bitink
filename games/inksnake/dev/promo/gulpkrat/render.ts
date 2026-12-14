import { drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpKratAudio } from './audio';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { drawYard, paintYard, SAND_UNDER, type Yard } from './ground';
import { bakeRat, drawAlarm, drawRat, drawRatShadow, drawSand, drawSlurpedTail, type RatCast } from './ratDraw';
import { ratAt } from './ratPose';
import { LOOP_S, wrap } from './story';
import { bakeWinder, drawWinder, headOnScreen, type WinderCast } from './winder';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, scoreAt, SCORE_TEXT } from './words';

/** Draws the sidewinder and kangaroo rat short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly winder: WinderCast;
  readonly rat: RatCast;
}

function drawWords(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const head = headOnScreen(t, view);
  const score = scoreAt(t);
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.min(900, Math.max(200, head.x + 60)), head.y - 200 - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Night over the dunes: the sand cooled to moonlit blue-grey, deeper towards the frame's edges. */
function drawNight(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#6a6788';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 360, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(16,20,40,0)');
  g.addColorStop(0.6, 'rgba(16,20,40,0.32)');
  g.addColorStop(1, 'rgba(10,12,30,0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const rat = ratAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = SAND_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  drawNight(ctx);
  if (rat) drawRatShadow(ctx, rat, view);
  drawWinder(ctx, cast.winder, t, boil, view, (underJaw) => {
    if (!rat) return;
    drawRat(ctx, cast.rat, rat, t, boil, view, underJaw);
    drawSlurpedTail(ctx, rat, t, view);
  });
  drawSand(ctx, cast.rat, t, boil, view);
  drawAlarm(ctx, t, rat, view);
  ctx.restore();
  drawWords(ctx, t, view);
}

export async function createGulpKrat(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(), winder: bakeWinder(), rat: bakeRat() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpKratAudio };
}
