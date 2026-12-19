import { drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpRaccoonAudio } from './audio';
import { drawBadge, loadDewyFace } from './badge';
import { groundAt, shakeAt, viewAt } from './camera';
import { drawYard, MARSH_UNDER, paintYard, type Yard } from './ground';
import { bakePython, drawPython, type PythonCast } from './python';
import { bakeRaccoon, drawAlarm, drawRaccoon, drawRaccoonShadow, drawSlurpedTail, drawTufts, type RaccoonCast } from './raccoonDraw';
import { raccoonAt } from './raccoonPose';
import { LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT } from './words';

/** Draws the Burmese python and raccoon short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly python: PythonCast;
  readonly raccoon: RaccoonCast;
  readonly dewy: HTMLImageElement;
}

function drawWords(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawBadge(ctx, cast.dewy, t);
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** The marsh's warm afternoon haze, deeper green at the frame's edges, so the grey raccoon and the python stand out in the middle. */
function drawMarshLight(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#9a9478';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(30,40,22,0)');
  g.addColorStop(0.6, 'rgba(30,40,22,0.3)');
  g.addColorStop(1, 'rgba(20,30,16,0.65)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const raccoon = raccoonAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = MARSH_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  drawMarshLight(ctx);
  if (raccoon) drawRaccoonShadow(ctx, raccoon, view);
  drawPython(ctx, cast.python, t, boil, view, () => {
    if (!raccoon) return;
    drawRaccoon(ctx, cast.raccoon, raccoon, t, boil, view);
    drawSlurpedTail(ctx, raccoon, t, view);
  });
  drawTufts(ctx, cast.raccoon, t, boil, view);
  drawAlarm(ctx, t, raccoon, view);
  ctx.restore();
  drawWords(ctx, cast, t);
}

export async function createGulpRaccoon(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(), python: bakePython(), raccoon: bakeRaccoon(), dewy: await loadDewyFace() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpRaccoonAudio };
}
