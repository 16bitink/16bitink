import { INK } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { drawOrca } from '../foodchain/art/orca';
import { ramp, VIDEO } from '../short';
import { css, drawRays, drawSnow, drawVignette, drawWater, type Rgb } from './sea';
import { AT, bellAt, CUTS, cycles, DINNER_GUESTS, guestsAt, wrap } from './story';

/**
 * "Then about FIFTY orcas came to dinner!": the sea filling with orcas from
 * every side, near and far, fifty in all by "came", all streaming down to
 * the dark shape far below (the whale, out of frame: only its shadow), and a
 * dinner bell ringing on "dinner!" (wild, cartoon; nothing of the meal shown).
 */

const TOP: Rgb = [40, 104, 140];
const MID: Rgb = [14, 50, 86];
const BOTTOM: Rgb = [3, 10, 24];
/** Where they're all heading: the whale's shadow, low in the frame. */
const TABLE = { x: 540, y: 1650 } as const;
/** Seconds a guest takes to glide in. */
const GLIDE_S = 0.55;

export interface Guest {
  /** Where it ends up (screen px), where it comes in from, its size, and the order it arrives in. */
  readonly x: number;
  readonly y: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly len: number;
  readonly depth: number;
  readonly phase: number;
}

/** The fifty: spread over the frame in three depths, each coming in from the nearest edge. */
export const GUESTS: readonly Guest[] = (() => {
  const rng = createRng(1950);
  return Array.from({ length: DINNER_GUESTS }, (_, i) => {
    const depth = i % 5 === 0 ? 2 : i % 2 === 0 ? 1 : 0;
    const x = 40 + rng() * 1000;
    const y = 300 + rng() * 1300;
    const len = [150, 220, 330][depth]! * (0.9 + rng() * 0.2);
    const left = x < 540;
    const fromX = left ? -400 - rng() * 300 : VIDEO.width + 400 + rng() * 300;
    const fromY = y - 300 - rng() * 400;
    return { x, y, fromX, fromY, len, depth, phase: rng() * Math.PI * 2 };
  });
})();

/** When each guest starts coming in: the first time the count passes its number. */
const ENTRANCES: readonly number[] = (() => {
  const out: number[] = [];
  let n = 0;
  for (let t = CUTS.dinner; t < CUTS.alone && n < DINNER_GUESTS; t += 1 / 120) {
    while (n < guestsAt(t)) {
      out.push(t - (n < 4 ? GLIDE_S : 0));
      n++;
    }
  }
  while (out.length < DINNER_GUESTS) out.push(CUTS.dinner);
  return out;
})();

export function guestAt(g: Guest, i: number, t: number): { x: number; y: number; angle: number; seen: number } {
  const u = wrap(t);
  const v = ramp(u, ENTRANCES[i]!, ENTRANCES[i]! + GLIDE_S);
  // Once in, it keeps swimming slowly down towards the table.
  const on = Math.max(0, u - ENTRANCES[i]! - GLIDE_S);
  const toward = Math.atan2(TABLE.y - g.y, TABLE.x - g.x);
  const x = g.fromX + (g.x - g.fromX) * v + Math.cos(toward) * 40 * on;
  const y = g.fromY + (g.y - g.fromY) * v + Math.sin(toward) * 40 * on + 10 * Math.sin(cycles(5, t) + g.phase);
  const glide = Math.atan2(g.y - g.fromY, g.x - g.fromX);
  const mix = 0.6 * v * v;
  const dx = (1 - mix) * Math.cos(glide) + mix * Math.cos(toward);
  const dy = (1 - mix) * Math.sin(glide) + mix * Math.sin(toward);
  // Kept closer to level than their true line: a crowd swimming in, not falling.
  const angle = Math.atan2(dy * 0.45, dx);
  return { x, y, angle, seen: u >= ENTRANCES[i]! ? 1 : 0 };
}

/** A brass dinner bell on "dinner!", swinging, with ring lines. */
function drawBell(ctx: CanvasRenderingContext2D, t: number): void {
  const show = bellAt(t);
  if (show <= 0.005) return;
  const s = wrap(t) - AT.dinner;
  const swing = 0.45 * Math.sin(s * 22) * Math.exp(-s * 2);
  ctx.save();
  ctx.globalAlpha = show;
  ctx.translate(540, 360);
  ctx.scale(0.6 + 0.4 * show, 0.6 + 0.4 * show);
  ctx.rotate(swing);
  // The wooden handle.
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath();
  ctx.roundRect(-16, -110, 32, 70, 12);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  // The bell.
  const body = new Path2D();
  body.moveTo(-18, -44);
  body.bezierCurveTo(-60, -40, -58, 30, -92, 70);
  body.lineTo(92, 70);
  body.bezierCurveTo(58, 30, 60, -40, 18, -44);
  body.closePath();
  const g = ctx.createLinearGradient(-90, 0, 90, 0);
  g.addColorStop(0, '#9a6a1c');
  g.addColorStop(0.35, '#f6d36a');
  g.addColorStop(0.6, '#d9a338');
  g.addColorStop(1, '#7a5014');
  ctx.fillStyle = g;
  ctx.fill(body);
  ctx.stroke(body);
  ctx.fillStyle = '#5a3a10';
  ctx.beginPath();
  ctx.ellipse(0, 72, 92, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2a10';
  ctx.beginPath();
  ctx.arc(10 * Math.sin(swing * 3), 86, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ring lines either side.
  ctx.save();
  ctx.globalAlpha = show * (0.5 + 0.5 * Math.abs(Math.sin(s * 22)));
  ctx.strokeStyle = '#fff2c0';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(540, 380, 140 + k * 34, side < 0 ? Math.PI * 0.85 : -Math.PI * 0.15, side < 0 ? Math.PI * 1.15 : Math.PI * 0.15);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawDinner(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, t: number): void {
  drawWater(ctx, sheet, TOP, MID, BOTTOM);
  drawRays(ctx, t, 1, -150, '210,236,250', 1800);
  drawSnow(ctx, t, '#dfe8ff', 0.8, wrap(t) * 120);
  // The table: the whale's dark shadow far below, out of frame.
  const sh = ctx.createRadialGradient(TABLE.x, TABLE.y + 120, 40, TABLE.x, TABLE.y + 120, 700);
  sh.addColorStop(0, 'rgba(2,6,14,0.85)');
  sh.addColorStop(1, 'rgba(2,6,14,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 1000, VIDEO.width, 920);
  for (const depth of [0, 1, 2]) {
    GUESTS.forEach((g, i) => {
      if (g.depth !== depth) return;
      const p = guestAt(g, i, t);
      if (!p.seen) return;
      const flip = Math.cos(p.angle) < 0;
      drawOrca(ctx, p.x, p.y, g.len, p.angle, t, { tail: cycles(36 + (i % 7), t), jaw: 0.1 }, flip);
    });
    // Water between the depths: the far ones hazed.
    if (depth < 2) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = css(MID);
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      ctx.restore();
    }
  }
  drawVignette(ctx, 0.45);
  drawBell(ctx, t);
}
