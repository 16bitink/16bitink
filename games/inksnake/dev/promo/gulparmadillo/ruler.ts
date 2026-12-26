import { INK, PAPER_FILL } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { ramp } from '../short';
import { type View, toScreen } from './camera';
import { airHeight, APEX_AT, AXIS_Y, BOING_AT, FALL_AT, GROUND_Y } from './story';
import { RULER_LABEL } from './words';

/** The jump, measured: a ruler line from the ground up to the hanging armadillo's feet, and how high that is. */
const X = 405;
const TICK = 72;

export const rulerAlpha = (t: number): number => ramp(t, APEX_AT - 0.12, APEX_AT + 0.1) * (1 - ramp(t, FALL_AT - 0.05, FALL_AT + 0.12));

/** The words wait for "BOING" to go. */
const labelAlpha = (t: number): number => rulerAlpha(t) * ramp(t, BOING_AT + 0.92, BOING_AT + 1.04);

export function drawRuler(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = rulerAlpha(t);
  if (alpha <= 0) return;
  const top = AXIS_Y - airHeight(APEX_AT) + 205;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  for (const [colour, wide] of [[INK, 13], [PAPER_FILL, 6]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(X, top);
    ctx.lineTo(X, GROUND_Y);
    ctx.moveTo(X - 44, top);
    ctx.lineTo(X + 44, top);
    for (let i = 1; top + i * TICK < GROUND_Y; i++) {
      ctx.moveTo(X, top + i * TICK);
      ctx.lineTo(X - (i % 4 === 0 ? 40 : 22), top + i * TICK);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRulerLabel(ctx: CanvasRenderingContext2D, t: number, v: View): void {
  const alpha = labelAlpha(t);
  if (alpha <= 0) return;
  const at = toScreen(v, { x: X, y: AXIS_Y - airHeight(APEX_AT) + 205 });
  const ink = { fill: INK, halo: PAPER_FILL };
  drawTextLine(ctx, RULER_LABEL[0], at.x + 270, at.y + 190, 205, 700, alpha, ink);
  drawTextLine(ctx, RULER_LABEL[1], at.x + 270, at.y + 325, 135, 700, alpha, ink);
}
