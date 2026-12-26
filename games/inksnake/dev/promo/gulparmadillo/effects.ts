import { INK, PAPER_FILL } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { ramp } from '../short';
import type { Pt } from '../sprites';
import { boaPose } from './boa';
import { viewAt } from './camera';
import { spineAt } from './pose';
import { BOING_AT, CLONKS, GROUND_Y, HOPS, LAND_AT, NECK_W, THUD_AT } from './story';
import { alarmAt, boingAt, CLONK_WORDS, clonkAt, type Pop } from './words';

/** The comic marks round the action: the snake's shadow, sparks off the armour, speed lines, the words that pop. */

const stroke = (ctx: CanvasRenderingContext2D, a: Pt, b: Pt, width: number, colour: string): void => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
};

/** The boa's shadow: under every stretch of it that is near the ground, fainter as it lifts. */
export function drawBoaShadow(ctx: CanvasRenderingContext2D, t: number): void {
  const near = spineAt(t, 300).filter((_, i) => i % 8 === 0).map((p) => ({ x: p.x, h: Math.max(0, GROUND_Y - NECK_W / 2 - p.y) }));
  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = INK;
  for (const p of near) {
    ctx.globalAlpha = 0.17 * Math.max(0, 1 - p.h / 420);
    ctx.beginPath();
    ctx.ellipse(p.x + 12, GROUND_Y + 4, 62, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Sparks where the upper lip knocks on each band. */
export function drawSparks(ctx: CanvasRenderingContext2D, t: number): void {
  const k = CLONKS.findIndex((c) => t >= c && t < c + 0.12);
  if (k < 0) return;
  const s = (t - CLONKS[k]!) / 0.12;
  const at = boaPose(t).q.tipU;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalAlpha = 1 - s * 0.7;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.32 + 0.13 * i) + 0.2 * (k % 2);
    const [r0, r1] = [34 + 46 * s, 66 + 74 * s];
    const [p, q] = [{ x: at.x - 14 + Math.cos(a) * r0, y: at.y - 24 + Math.sin(a) * r0 }, { x: at.x - 14 + Math.cos(a) * r1, y: at.y - 24 + Math.sin(a) * r1 }];
    stroke(ctx, p, q, 13, INK);
    stroke(ctx, p, q, 6, '#ffd873');
  }
  ctx.restore();
}

const STREAKS: readonly (readonly [x: number, y: number, long: number])[] = [[70, 200, 330], [205, 1300, 240], [330, 700, 300], [610, 1700, 280], [760, 400, 260], [900, 1150, 340], [1010, 1900, 260]];
const SPAN = 2300;

/** Speed lines down the screen, streaming past as fast as the camera climbs or drops. */
export function drawSpeedLines(ctx: CanvasRenderingContext2D, t: number): void {
  const v = viewAt(t);
  const speed = Math.abs(viewAt(t + 0.02).y - viewAt(t - 0.02).y) / 0.04;
  const alpha = 0.55 * ramp(speed, 700, 2000) * (t > BOING_AT && t < LAND_AT ? 1 : 0);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  for (const [x, y0, long] of STREAKS) {
    const y = ((((y0 - v.y * v.zoom) % SPAN) + SPAN) % SPAN) - 350;
    stroke(ctx, { x, y }, { x, y: y + long }, 6, PAPER_FILL);
  }
  ctx.restore();
}

function word(ctx: CanvasRenderingContext2D, text: string, at: Pt, size: number, turn: number, p: Pop | null, fill: string): void {
  if (!p || p.scale <= 0) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn);
  ctx.scale(p.scale, p.scale);
  drawTextLine(ctx, text, 0, 0, size, 700, p.alpha, { fill, halo: PAPER_FILL });
  ctx.restore();
}

const RED = '#b3322b';
/** In screen px: the words stay put while the camera moves. */
export function drawPops(ctx: CanvasRenderingContext2D, t: number): void {
  clonkAt(t).forEach((p, i) => word(ctx, 'clonk', { x: 270 + 270 * i, y: 500 - 70 * (i % 2) }, 185, [-0.16, 0.08, 0.16][i % CLONK_WORDS.length]!, p, INK));
  word(ctx, '!', { x: 740, y: 700 }, 330, 0.1, alarmAt(t), RED);
  word(ctx, 'BOING', { x: 540, y: 1185 }, 305, -0.07, boingAt(t), RED);
}

/** The whole snake is off the ground: the frame jolts as it lands. */
export function shakeAt(t: number): Pt {
  const jolts = [{ at: CLONKS[0]! - 0.4, amp: 8 }, ...CLONKS.map((at) => ({ at, amp: 6 })), { at: LAND_AT + 0.02, amp: 10 }, { at: THUD_AT, amp: 24 }, ...HOPS.map((h) => ({ at: h.at + h.dur, amp: 5 + h.all / 14 }))];
  return jolts.reduce<Pt>((sum, j) => {
    const s = t - j.at;
    if (s < 0 || s > 0.3) return sum;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    return { x: sum.x + amp * Math.sin(s * 120), y: sum.y + amp * 0.8 * Math.cos(s * 150) };
  }, { x: 0, y: 0 });
}

