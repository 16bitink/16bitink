import { RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpHornbillAudio } from './audio';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { drawYard, FLOOR_UNDER, paintYard, type Yard } from './ground';
import { bakeHornbill, drawAlarm, drawHornbill, drawHornbillShadow, type HornbillCast } from './hornbillDraw';
import { hornbillAt } from './pose';
import { bakeSnake, drawSnake, type SnakeCast } from './snake';
import { LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT } from './words';

/** Draws the Burmese python and rhinoceros hornbill short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly snake: SnakeCast;
  readonly bird: HornbillCast;
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, CREDIT_TEXT.x, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Morning in the forest: warm low sun slanting through the trees in pale shafts, the corners still in shade. */
function drawMorning(ctx: CanvasRenderingContext2D): void {
  const [w, h] = [VIDEO.width + 80, VIDEO.height + 80];
  ctx.save();
  ctx.translate(-40, -40);
  ctx.globalCompositeOperation = 'screen';
  const warm = ctx.createLinearGradient(0, 0, w, h * 0.7);
  warm.addColorStop(0, 'rgba(255,214,140,0.5)');
  warm.addColorStop(0.55, 'rgba(255,226,170,0.26)');
  warm.addColorStop(1, 'rgba(255,226,170,0.1)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, w, h);
  for (const [x, width, alpha] of [[60, 120, 0.16], [340, 70, 0.12], [620, 150, 0.16], [900, 90, 0.1]] as const) {
    const g = ctx.createLinearGradient(x, 0, x + width, 0);
    g.addColorStop(0, 'rgba(255,236,176,0)');
    g.addColorStop(0.5, `rgba(255,236,176,${alpha})`);
    g.addColorStop(1, 'rgba(255,236,176,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + 260, 0);
    ctx.lineTo(x + 260 + width, 0);
    ctx.lineTo(x - 520 + width, h);
    ctx.lineTo(x - 520, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  const shade = ctx.createRadialGradient(w / 2, 860, 420, w / 2, 940, 1300);
  shade.addColorStop(0, 'rgba(10,22,8,0)');
  shade.addColorStop(1, 'rgba(10,22,8,0.3)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view: View = viewAt(t);
  const bird = hornbillAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = FLOOR_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(80,70,34,0.34)';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  drawMorning(ctx);
  if (bird) drawHornbillShadow(ctx, bird, view);
  drawSnake(ctx, cast.snake, t, boil, view, () => {
    if (bird) drawHornbill(ctx, cast.bird, bird, boil, view);
  });
  drawAlarm(ctx, t, bird, view);
  ctx.restore();
  drawWords(ctx, t);
}

export function createGulpHornbill(ctx: CanvasRenderingContext2D): Short {
  const cast: Cast = { yard: paintYard(), snake: bakeSnake(), bird: bakeHornbill() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpHornbillAudio };
}
