import { CAPTION_FONT, drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpOpossumAudio } from './audio';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { drawPorchLight, drawYard, paintYard, SAND_UNDER, type Yard } from './ground';
import { bakeOpossum, drawAlarm, drawOpossum, drawOpossumShadow, drawSlurpedTail, type OpossumCast } from './opossumDraw';
import { opossumAt } from './opossumPose';
import { bakePython, drawPython, headOnScreen, type PythonCast } from './python';
import { LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, type Caption, captionAlpha, CREDIT_TEXT } from './words';

/** Draws the Burmese python and opossum short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly python: PythonCast;
  readonly opossum: OpossumCast;
}

/** The widest a caption line may be, px. */
const CAPTION_WIDTH = 960;
/** Line height as a share of the type size. */
const LEADING = 1.0;

/** One caption in the handwriting face, its lines centred, shrunk to fit the width. */
function drawCaption(ctx: CanvasRenderingContext2D, c: Caption, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.font = `700 ${c.size}px ${CAPTION_FONT}`;
  const widest = Math.max(...c.lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  const size = widest > CAPTION_WIDTH ? (c.size * CAPTION_WIDTH) / widest : c.size;
  c.lines.forEach((line, i) => drawTextLine(ctx, line, VIDEO.width / 2, c.y + i * size * LEADING, size, 700, alpha));
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 760 - 110 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawCaption(ctx, c, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Night over the yard: the grass cooled to moonlit blue, deeper towards the frame's edges (the porch light's glow goes on after). */
function drawNight(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#5a6a86';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  const g = ctx.createRadialGradient(VIDEO.width / 2, 960, 420, VIDEO.width / 2, 960, 1300);
  g.addColorStop(0, 'rgba(10,16,34,0)');
  g.addColorStop(0.6, 'rgba(10,16,34,0.32)');
  g.addColorStop(1, 'rgba(6,10,26,0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

/** A warm pool of the porch light on the action, so the swallow reads at night; it stands still, so the loop closes. */
function drawActionGlow(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(540, 900);
  ctx.scale(1, 0.8);
  const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 640);
  g.addColorStop(0, 'rgba(255,214,130,0.3)');
  g.addColorStop(0.5, 'rgba(255,190,100,0.14)');
  g.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-700, -700, 1400, 1400);
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view: View = viewAt(t);
  const opossum = opossumAt(t);
  const layers = groundAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = SAND_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, layers);
  drawNight(ctx);
  drawPorchLight(ctx, layers);
  drawActionGlow(ctx);
  if (opossum) drawOpossumShadow(ctx, opossum, view);
  drawPython(ctx, cast.python, t, boil, view, (underJaw) => {
    if (!opossum) return;
    drawOpossum(ctx, cast.opossum, opossum, t, boil, view, underJaw);
    drawSlurpedTail(ctx, opossum, t, view);
  });
  drawAlarm(ctx, t, opossum, view);
  ctx.restore();
  drawWords(ctx, t);
}

export function createGulpOpossum(ctx: CanvasRenderingContext2D): Short {
  const cast: Cast = { yard: paintYard(), python: bakePython(), opossum: bakeOpossum() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpOpossumAudio };
}
