import { makeDraw } from '../../../src/art/kit';
import { RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import { BAT, BAT_BODY, drawWing, silhouette } from './batArt';
import { alarmAnchor, type BatPose } from './batPose';
import { BAT_K, RUMP, wingAt } from './batShape';
import { SCREEN_TURN, toScreen, unturn, type View } from './camera';
import { alarmAt } from './words';

/** Draws the bat, its shadow and its "!" (batPose.ts has the poses). */

export interface BatCast {
  readonly body: Sprite;
}

export const bakeBat = (): BatCast => ({ body: bakeSprite(BAT_BODY, 'body', 18, 860, BAT.line) });

/** Puts the bat's art frame on the canvas: its nose at the origin, art units, facing along its axis. */
function enter(ctx: CanvasRenderingContext2D, b: BatPose, view: View, shift: Pt = { x: 0, y: 0 }): void {
  const off = unturn(shift);
  const p = toScreen(view, { x: b.x + off.x, y: b.y + off.y });
  ctx.translate(p.x, p.y);
  // As batPoint: its body (art −x) along the row, its right side (art +y) down the screen.
  ctx.rotate(-b.tilt + SCREEN_TURN);
  ctx.scale(BAT_K * view.zoom, BAT_K * view.zoom);
}

const wingsOf = (b: BatPose): readonly [ReturnType<typeof wingAt>, ReturnType<typeof wingAt>] => [
  wingAt(-1, b.fold, b.up, b.trail[-1], b.fan[-1]),
  wingAt(1, b.fold, b.up, b.trail[1], b.fan[1]),
];

export function drawBatShadow(ctx: CanvasRenderingContext2D, b: BatPose, view: View): void {
  const lift = b.lift;
  ctx.save();
  enter(ctx, b, view, { x: 30 + 110 * lift, y: 50 + 170 * lift });
  ctx.filter = `blur(${Math.max(2, (10 + 22 * lift) * view.zoom)}px)`;
  ctx.globalAlpha = 0.24 - 0.08 * lift;
  ctx.fillStyle = '#060d08';
  for (const shape of silhouette(wingsOf(b))) {
    ctx.beginPath();
    shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const softMin = (a: number, b: number): number => (a ** -8 + b ** -8) ** -0.125;

/**
 * Where the lips hold it, the membrane is gathered in towards their gape
 * (funnelled, the further from the lips the less), a slurped wing is pulled
 * in at the lips and whips as it goes, and the folded wingtips flick once.
 */
function wingWarp(b: BatPose, side: -1 | 1, t: number): (p: Pt) => Pt {
  const pulled = Number.isFinite(b.wingIn[side]) ? b.wingIn[side] / BAT_K : 0;
  const slurping = pulled > 0;
  return (p) => {
    const x = p.x + pulled;
    const a = -x;
    let y = p.y;
    const tipward = Math.max(0, Math.min(1, (a - RUMP) / 5));
    y += side * b.flick * 1.6 * tipward;
    if (slurping && a > b.rim) y += side * 0.9 * Math.sin(a * 1.4 - t * 34) * Math.min(1, (a - b.rim) / 3);
    if (Number.isFinite(b.rim)) {
      const lim = Math.max(0.6, b.gape) + Math.max(0, a - b.rim) * 8;
      y = Math.sign(y) * softMin(Math.max(1e-3, Math.abs(y)), lim);
    }
    return { x, y };
  };
}

export function drawBat(ctx: CanvasRenderingContext2D, cast: BatCast, b: BatPose, t: number, boil: number, view: View): void {
  const wings = wingsOf(b);
  ctx.save();
  enter(ctx, b, view);
  const d = makeDraw(ctx, 9100 + boil, boil, 0, BAT.line);
  // The upper wing (its left) and the lower (its right), behind the body.
  drawWing(d, wings[0], -1, wingWarp(b, -1, t));
  drawWing(d, wings[1], 1, wingWarp(b, 1, t));
  const k = 1 + 0.03 * b.shudder;
  drawSprite(ctx, cast.body, boil, { x: 0, y: 0, scale: k });
  ctx.restore();
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, b: BatPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !b) return;
  const q = toScreen(view, alarmAnchor(b));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 280 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
