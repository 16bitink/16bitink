import { drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpBatAudio } from './audio';
import { drawBadge, loadDewyFace } from './badge';
import { bakeBat, type BatCast, drawAlarm, drawBat, drawBatShadow } from './batDraw';
import { batAt } from './batPose';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { drawYard, LOAM_UNDER, paintYard, type Yard } from './ground';
import { bakeSnake, drawSnake, headOnScreen, type SnakeCast } from './snake';
import { LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, scoreAt, SCORE_TEXT } from './words';

/** Draws the paradise flying snake and fruit bat short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly snake: SnakeCast;
  readonly bat: BatCast;
  readonly dewy: HTMLImageElement;
}

function drawWords(ctx: CanvasRenderingContext2D, cast: Cast, t: number, view: View): void {
  const head = headOnScreen(t, view);
  const score = scoreAt(t);
  // Kept clear of the caption line above it and inside the safe area.
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.min(900, Math.max(200, head.x + 60)), Math.max(660, head.y - 200) - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawBadge(ctx, cast.dewy, t);
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Deep green shade pooled at the frame's edges, as under the canopy. */
function drawUndergrowth(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(16,30,22,0)');
  g.addColorStop(0.6, 'rgba(16,30,22,0.4)');
  g.addColorStop(1, 'rgba(10,22,16,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const bat = batAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = LOAM_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  // Dusk under the canopy: the floor dimmed, so the warm bat and the bright green snake stand out from it.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#56604e';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  drawUndergrowth(ctx);
  if (bat) drawBatShadow(ctx, bat, view);
  drawSnake(ctx, cast.snake, t, boil, view, () => {
    if (bat) drawBat(ctx, cast.bat, bat, t, boil, view);
  });
  drawAlarm(ctx, t, bat, view);
  ctx.restore();
  drawWords(ctx, cast, t, view);
}

export async function createGulpBat(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(), snake: bakeSnake(), bat: bakeBat(), dewy: await loadDewyFace() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpBatAudio };
}
