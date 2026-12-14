import { INK } from '../../../src/art/palette';
import type { Pt } from '../sprites';
import { toScreen, type View } from './camera';
import { NECK_W, REAR_AT, STRIKE_AT } from './story';

/**
 * The rattle on the sidewinder's tail tip: a short stack of dry, buff-grey
 * keratin segments, each a rounded bell lapped over the next, darker at the
 * seams, inked. It buzzes (a quick side-to-side blur) while the snake lifts
 * its head to strike, still again by the strike.
 */
const SEGMENTS = 6;
const SEG_LEN = 0.2 * NECK_W;
const SEG_W = 0.34 * NECK_W;

/** The buzz, px of sideways shake at the tip: only between lifting its head and the strike. */
export function rattleBuzz(t: number): number {
  if (t < REAR_AT || t > STRIKE_AT - 0.15) return 0;
  return Math.sin(t * 2 * Math.PI * 22) * 0.12 * NECK_W;
}

/** `spine` in world units, from the head back: the rattle carries on from its last point. */
export function drawRattle(ctx: CanvasRenderingContext2D, spine: readonly Pt[], view: View, t: number): void {
  if (spine.length < 6) return;
  const end = spine[spine.length - 1]!;
  const prev = spine[spine.length - 6]!;
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
  const at = toScreen(view, end);
  const k = view.zoom;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(ang);
  ctx.translate(0, rattleBuzz(t) * k);
  ctx.lineJoin = 'round';
  for (let i = SEGMENTS - 1; i >= 0; i--) {
    const x0 = (i * SEG_LEN - SEG_LEN * 0.35) * k;
    const w = SEG_W * (1 - 0.07 * i) * k;
    const l = SEG_LEN * 1.35 * k;
    ctx.beginPath();
    ctx.moveTo(x0, -w * 0.32);
    ctx.bezierCurveTo(x0 + l * 0.35, -w * 0.62, x0 + l * 0.9, -w * 0.55, x0 + l, -w * 0.12);
    ctx.lineTo(x0 + l, w * 0.12);
    ctx.bezierCurveTo(x0 + l * 0.9, w * 0.55, x0 + l * 0.35, w * 0.62, x0, w * 0.32);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -w * 0.6, 0, w * 0.6);
    g.addColorStop(0, '#efe2c2');
    g.addColorStop(0.45, '#cdb88f');
    g.addColorStop(1, '#8c7652');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, 2.6 * k);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,64,40,0.5)';
    ctx.lineWidth = Math.max(1, 1.6 * k);
    ctx.beginPath();
    ctx.moveTo(x0 + l * 0.72, -w * 0.4);
    ctx.quadraticCurveTo(x0 + l * 0.82, 0, x0 + l * 0.72, w * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}
