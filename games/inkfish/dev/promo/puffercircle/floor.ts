import { INK } from '../../../src/art/pen';
import { VIDEO, ramp } from '../short';
import type { Sprite } from '../sprites';
import { drawPuffer } from './fishfx';
import { drawDust, hash, SAND } from './scene';
import { beatAt, CUTS, wrap } from './story';

/**
 * "Swimming, flapping its fins, day after day": the fish from the side,
 * hovering over the seabed, its fins beating, sand puffing up under it, and
 * the ridges in the sand growing higher as the days go by.
 */

const GROUND = 1050;
const FISH = { x: 540, y: 800, length: 560 } as const;

/** The sand's top edge at x (px), the ridges rising with `grown` 0 .. 1. */
const groundAt = (x: number, grown: number): number => GROUND - grown * 46 * (0.5 + 0.5 * Math.cos((x / 150) * Math.PI * 2)) + 5 * Math.sin(x * 0.05);

/** The seabed: a sand mass with an ink edge and hatching on each ridge's shadow side. */
function drawGround(ctx: CanvasRenderingContext2D, grown: number, boil: number): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, VIDEO.height + 10);
  for (let x = -10; x <= VIDEO.width + 10; x += 10) ctx.lineTo(x, groundAt(x, grown));
  ctx.lineTo(VIDEO.width + 10, VIDEO.height + 10);
  ctx.closePath();
  ctx.fillStyle = SAND;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x < VIDEO.width + 20; x += 15) {
    const y = groundAt(x, grown);
    const slope = groundAt(x + 6, grown) - groundAt(x - 6, grown);
    if (slope <= 0) continue;
    const j = hash(x + boil * 17);
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x + 8, y + 30 + 60 * Math.min(1, slope / 20) + 8 * j);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = -10; x <= VIDEO.width + 10; x += 10) {
    const y = groundAt(x, grown) + (hash(x + boil * 9) - 0.5) * 1.4;
    if (x === -10) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Sand kicked up by the fins: puffs rising off the bed under the fish, each on its own cycle (screen px). */
function drawKickedSand(ctx: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 6; i++) {
    const age = (((t - CUTS.floor) * 0.9 + i / 6) % 1 + 1) % 1;
    const x = FISH.x - 230 + i * 92 + 20 * Math.sin(i * 2.1);
    drawDust(ctx, x, groundAt(x, 1) - 14 - age * 120, 70, age, i * 7.3);
  }
}

export function drawFloor(ctx: CanvasRenderingContext2D, water: HTMLCanvasElement, sprite: Sprite, t: number, boil: number): void {
  const u = wrap(t);
  const grown = 0.15 + 0.85 * ramp(u, CUTS.floor, CUTS.love - 0.2);
  ctx.drawImage(water, 0, 0);
  // Light shafts: soft pale bands, drifting.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,235,0.08)';
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 270 + 30 * Math.sin(u * 0.8 + i);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 330, GROUND);
    ctx.lineTo(x + 170, GROUND);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawGround(ctx, grown, boil);
  drawKickedSand(ctx, u);
  const bob = 10 * Math.sin(u * 7);
  drawPuffer(ctx, sprite, boil, {
    x: FISH.x, y: FISH.y + bob, length: FISH.length, heading: 0, beat: beatAt(u) * 1.6, effort: 0.9, flap: 1, smug: 0,
  });
}
