import { drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpFoxAudio } from './audio';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { drawYard, paintYard, EARTH_UNDER, type Yard } from './ground';
import { bakeFox, drawAlarm, drawFox, drawFoxShadow, drawSlurpedTail, type FoxCast } from './foxDraw';
import { foxAt } from './foxPose';
import { bakePython, drawPython, type PythonCast } from './python';
import { LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, captionLines, CREDIT_TEXT } from './words';

/** Draws the African rock python and red fox short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly python: PythonCast;
  readonly fox: FoxCast;
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) {
    const alpha = captionAlpha(c, t);
    for (const line of captionLines(c)) drawTextLine(ctx, line.text, VIDEO.width / 2, line.y, c.size, 700, alpha);
  }
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Midday sun over the dry grass: a warm glaze, the light falling from the upper left, a little deeper at the frame's foot. */
function drawSun(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(240, 300, 200, 420, 700, 1500);
  g.addColorStop(0, 'rgba(255,236,190,0.22)');
  g.addColorStop(0.55, 'rgba(255,220,160,0)');
  g.addColorStop(1, 'rgba(90,50,20,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view: View = viewAt(t);
  const fox = foxAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = EARTH_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  drawSun(ctx);
  if (fox) drawFoxShadow(ctx, fox, view);
  drawPython(ctx, cast.python, t, boil, view, (underJaw) => {
    if (!fox) return;
    drawFox(ctx, cast.fox, fox, t, boil, view, underJaw);
    drawSlurpedTail(ctx, fox, t, view);
  });
  drawAlarm(ctx, t, fox, view);
  ctx.restore();
  drawWords(ctx, t);
}

export async function createGulpFox(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(), python: bakePython(), fox: bakeFox() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpFoxAudio };
}
