import { drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpRatAudio } from './audio';
import { drawBadge, loadDewyFace } from './badge';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { bakeCobra, type CobraCast, drawCobra, headOnScreen } from './cobra';
import { drawYard, LOAM_UNDER, paintYard, type Yard } from './ground';
import { bakeRat, drawAlarm, drawRat, drawRatShadow, drawSlurpedTail, drawTufts, type RatCast } from './ratDraw';
import { ratAt } from './ratPose';
import { LOOP_S, wrap } from './story';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, scoreAt, SCORE_TEXT } from './words';

/** Draws the king cobra and giant bandicoot rat short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly cobra: CobraCast;
  readonly rat: RatCast;
  readonly dewy: HTMLImageElement;
}

function drawWords(ctx: CanvasRenderingContext2D, cast: Cast, t: number, view: View): void {
  const head = headOnScreen(t, view);
  const score = scoreAt(t);
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.min(900, Math.max(200, head.x + 60)), head.y - 200 - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1120 - 120 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawBadge(ctx, cast.dewy, t);
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Deep green shade pooled at the frame's edges, as under the canopy. */
function drawUndergrowth(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(24,38,22,0)');
  g.addColorStop(0.6, 'rgba(24,38,22,0.35)');
  g.addColorStop(1, 'rgba(18,32,18,0.7)');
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
  ctx.fillStyle = LOAM_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  // The canopy's shade over the loam, so the grey rat stands out from it.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#5c5844';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  drawUndergrowth(ctx);
  if (rat) drawRatShadow(ctx, rat, view);
  drawCobra(ctx, cast.cobra, t, boil, view, () => {
    if (!rat) return;
    drawRat(ctx, cast.rat, rat, t, boil, view);
    drawSlurpedTail(ctx, rat, t, view);
  });
  drawTufts(ctx, cast.rat, t, boil, view);
  drawAlarm(ctx, t, rat, view);
  ctx.restore();
  drawWords(ctx, cast, t, view);
}

export async function createGulpRat(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(), cobra: bakeCobra(), rat: bakeRat(), dewy: await loadDewyFace() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpRatAudio };
}
