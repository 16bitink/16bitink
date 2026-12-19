import { CAPTION_FONT, drawTextLine } from '../captions';
import { RED } from '../../../src/art/palette';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderGulpCoyoteAudio } from './audio';
import { groundAt, shakeAt, type View, viewAt } from './camera';
import { bakeCoyote, type CoyoteCast, drawAlarm, drawCoyote, drawCoyoteShadow, drawSlurpedTail } from './coyoteDraw';
import { coyoteAt } from './coyotePose';
import { drawDusk, drawYard, GROUND_UNDER, paintYard, type Yard } from './ground';
import { bakePython, drawPython, headOnScreen, type PythonCast } from './python';
import { LOOP_S, wrap } from './story';
import { biggerAt, type Caption, CAPTIONS, captionAlpha, CREDIT_TEXT, LINE_GAP } from './words';

/** Draws the python and coyote short (story.ts has the beats). */

interface Cast {
  readonly yard: Yard;
  readonly python: PythonCast;
  readonly coyote: CoyoteCast;
}

const MAX_WIDTH = VIDEO.width - 120;

/** A caption in the game's handwriting face (captions.ts), each line shrunk to fit the width if it must. */
function drawCaption(ctx: CanvasRenderingContext2D, c: Caption, t: number): void {
  const alpha = captionAlpha(c, t);
  if (alpha <= 0) return;
  c.text.split('\n').forEach((row, i) => {
    ctx.save();
    ctx.font = `700 ${c.size}px ${CAPTION_FONT}`;
    const w = ctx.measureText(row).width;
    ctx.restore();
    const size = w > MAX_WIDTH ? Math.floor((c.size * MAX_WIDTH) / w) : c.size;
    drawTextLine(ctx, row, VIDEO.width / 2, c.y + i * c.size * LINE_GAP, size, 700, alpha);
  });
}

function drawWords(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const bigger = biggerAt(t);
  if (bigger) {
    const head = headOnScreen(t, view);
    drawTextLine(ctx, 'Bigger!', Math.min(860, Math.max(220, head.x)), Math.min(1180, head.y + 260) - 110 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  }
  for (const c of CAPTIONS) drawCaption(ctx, c, t);
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const coyote = coyoteAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = GROUND_UNDER;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawYard(ctx, cast.yard, groundAt(t));
  if (coyote) drawCoyoteShadow(ctx, coyote, view);
  drawPython(ctx, cast.python, t, boil, view, (underJaw) => {
    if (!coyote) return;
    drawCoyote(ctx, cast.coyote, coyote, t, boil, view, underJaw);
    drawSlurpedTail(ctx, coyote, t, view);
  });
  drawAlarm(ctx, t, coyote, view);
  ctx.restore();
  drawDusk(ctx);
  drawWords(ctx, t, view);
}

export async function createGulpCoyote(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { yard: paintYard(groundAt(0)), python: bakePython(), coyote: bakeCoyote() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpCoyoteAudio };
}
