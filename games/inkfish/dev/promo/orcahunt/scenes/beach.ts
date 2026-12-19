import { INK, PAPER } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawFin, drawFoam } from '../shapes';
import { T } from '../timeline';
import { ease, win, YELLOW, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, W, H, type Scene } from './kit';

/**
 * Step 7's beach charge at Punta Norte, no contact shown: pups on a pebble
 * beach, an orca surges up the slope on a wave, its whole front out on the
 * sand; a half-second splash hides the snatch, then it wriggles back into
 * the surf. Then "only some do it", the ~50% bar, the shared
 * plate, and a beach umbrella folding itself up.
 */

const SLOPE = Math.atan2(660, 1220);
const shoreY = (x: number): number => H - (x - 700) * (660 / 1220);

export function scenery(ctx: CanvasRenderingContext2D, t: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, 500);
  sky.addColorStop(0, '#8fcdf0');
  sky.addColorStop(1, '#e8f6fb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const sea = ctx.createLinearGradient(0, 420, 0, H);
  sea.addColorStop(0, '#2a9ad6');
  sea.addColorStop(1, '#0b4f8f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 420 + 6 * Math.sin(t * 1.5), W, H);
  ctx.fillStyle = '#c9b28a';
  ctx.beginPath();
  ctx.moveTo(700, H);
  ctx.lineTo(W, 420);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90,75,55,0.35)';
  for (let k = 0; k < 120; k++) {
    const x = 760 + ((k * 97) % 1150);
    const y = shoreY(x) + 20 + ((k * 61) % 300);
    if (y < H) ctx.fillRect(x, y, 6, 4);
  }
  const surf = 0.5 + 0.5 * Math.sin(t * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(700 + 120 * surf, shoreY(700 + 120 * surf));
  ctx.lineTo(1000 + 120 * surf, shoreY(1000 + 120 * surf));
  ctx.stroke();
}

/** The pup nearest the sea is gone once the splash hides the snatch. */
export function pups(ctx: CanvasRenderingContext2D, t: number, scared: number): void {
  const taken = t >= T.snatch + 0.15;
  [1380, 1560, 1730].forEach((x, k) => {
    if (k === 0 && taken) return;
    animal(ctx, 'sealionPup', { x: x + scared * (k === 0 ? 20 : 60), y: shoreY(x) - 40, length: 170, t: t + k, face: k === 1 ? 1 : -1 });
  });
}

/** Where the orca's snout is: up out of the surf onto the sand, a hold, then sliding back. */
function orcaX(t: number): { x: number; u: number } {
  const up = along(t, T.charge - 0.6, T.snatch);
  const down = along(t, T.wriggle - 0.1, T.some + 0.4);
  const u = up * (1 - down);
  return { x: 260 + 1060 * u, u };
}

/** The wave the orca rides in on: water washing up the slope to `edge`, foam on its lip. */
function surge(ctx: CanvasRenderingContext2D, t: number, edge: number, a: number): void {
  const e = Math.max(700, edge);
  ctx.save();
  ctx.globalAlpha = a * 0.9;
  ctx.fillStyle = 'rgba(42,154,214,0.9)';
  ctx.beginPath();
  ctx.moveTo(700, H);
  ctx.lineTo(e, shoreY(e));
  ctx.lineTo(e + 30, shoreY(e) + 40);
  ctx.lineTo(760, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawFoam(ctx, e, shoreY(e) - 6, 190, (t * 1.1) % 1, 5);
  drawFoam(ctx, e - 140, shoreY(e - 140) + 20, 150, (t * 1.1 + 0.5) % 1, 9);
}

export function charge(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, u } = orcaX(t);
  if (u <= 0) return;
  const wriggling = t > T.wriggle - 0.1 && t < T.some + 0.4;
  const wriggle = wriggling ? Math.sin(t * 14) * 0.05 : 0;
  animal(ctx, 'orca', { x, y: shoreY(x) - 60, length: 640, t, face: 1, tilt: SLOPE + wriggle, beat: t * 3 });
  // The wave washes up over its tail, never past its middle.
  surge(ctx, t, x - 420, Math.min(1, u * 3));
}

/** A splash burst hiding the moment of the snatch (under half a second). */
export function burst(ctx: CanvasRenderingContext2D, t: number): void {
  const u = (t - T.snatch + 0.05) / 0.5;
  if (u <= 0 || u >= 1) return;
  const x = 1380;
  drawFoam(ctx, x, shoreY(x) - 70, 240, u * 0.9, 3);
  drawFoam(ctx, x + 40, shoreY(x) - 120, 160, Math.min(0.99, u * 1.1), 7);
}

function some(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.some, T.share - 0.2, 0.3);
  if (a <= 0) return;
  for (let k = 0; k < 10; k++) drawFin(ctx, 120 + k * 80, 330, 60, -1, a * (k % 4 === 1 ? 1 : 0.3), k % 4 === 1 ? '#0d0f12' : '#5a6670');
  caption(ctx, 'ONLY SOME ORCAS DO IT', 500, 400, a, t, T.some, 'REPORTED', 38, 800);
  const b = win(t, T.halfTime - 0.6, T.share - 0.2, 0.3);
  if (b <= 0) return;
  ctx.save();
  ctx.globalAlpha = b;
  ctx.fillStyle = 'rgba(6,16,28,0.7)';
  ctx.fillRect(100, 470, 800, 60);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(100, 470, 400 * ease((t - T.halfTime + 0.4) / 0.6), 60);
  ctx.restore();
  caption(ctx, 'EXPERIENCED HUNTERS: ~50% OF CHARGES CATCH A PUP', 500, 580, b, t, T.halfTime, 'REPORTED', 32, 760);
  caption(ctx, "RESEARCHERS' ESTIMATE · DISCOVER WILDLIFE", 500, 625, b, t, 0, undefined, 24);
}

function share(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.share, Infinity, 0.3);
  if (a <= 0) return;
  drawFin(ctx, 330, 470, 110, 1, a);
  drawFin(ctx, 520, 470, 100, -1, a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(425, 380, 90, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'THEY SHARE THE FOOD', { x: 425, y: 300, size: 40, maxWidth: 600 }, 700, a, YELLOW_ON_INK);
}

export function umbrella(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.wild - 1.7, Infinity, 0.3);
  const fold = along(t, T.beachDay, T.beachDay + 1);
  const x = 1500;
  const y = shoreY(x) - 230;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 230);
  ctx.stroke();
  const span = 170 * (1 - 0.85 * fold);
  ctx.fillStyle = '#e0322b';
  ctx.beginPath();
  ctx.moveTo(x - span, y + 40 * fold + 30);
  ctx.quadraticCurveTo(x, y - 90 * (1 - fold), x + span, y + 40 * fold + 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'BEACH DAY: CANCELLED', { x, y: y - 120, size: 40, maxWidth: 520 }, 700, a * ease((t - T.beachDay - 0.4) / 0.3), YELLOW_ON_INK);
}

export const BEACH: Scene = {
  from: T.wild - 1.7,
  to: T.next7 - 0.1,
  draw: (ctx, t) => {
    scenery(ctx, t);
    pups(ctx, t, along(t, T.charge, T.snatch));
    charge(ctx, t);
    burst(ctx, t);
    umbrella(ctx, t);
    caption(ctx, 'INTENTIONAL STRANDING · PUNTA NORTE · HOELZEL 1991', W / 2 - 80, 1010, win(t, T.charge, T.some, 0.3), t, T.charge, 'REPORTED', 36, 1300);
    some(ctx, t);
    share(ctx, t);
  },
};
