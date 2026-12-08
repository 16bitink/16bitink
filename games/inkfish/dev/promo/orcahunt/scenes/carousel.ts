import { INK } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawSurface } from '../sea';
import { T } from '../timeline';
import { ease, win, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, sea, W, type Scene } from './kit';

/**
 * Step 1's quick spectacle, the carousel (Norway): seen from below, four
 * orcas circle a herring school and squeeze it into a tight shining ball
 * near the surface; one slaps it with the underside of its tail (WHACK!),
 * stunned herring drift, an orca gulps them one at a time; a nugget basket
 * on "fish nuggets".
 */

const CX = 960;
const CY = 420;

function fjord(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'fjord', t, 0);
  drawSurface(ctx, 150, t, ['#c9dde6', '#eef6f8']);
  ctx.fillStyle = '#f4f7f8';
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.lineTo(0, 40);
  ctx.lineTo(380, 110);
  ctx.lineTo(700, 150);
  ctx.closePath();
  ctx.fill();
}

function ball(ctx: CanvasRenderingContext2D, t: number, squeeze: number, stunned: number, eaten: number): void {
  const r = 380 - 220 * squeeze;
  const n = 46;
  for (let k = 0; k < n; k++) {
    if (k < eaten) continue;
    const drift = k < 10 ? stunned : 0;
    const a = (k / n) * Math.PI * 2 + t * (1.4 - drift * 1.2) * (k % 2 ? 1 : -1) * 0.5;
    const rr = r * (0.3 + ((k * 53) % 13) / 18);
    const x = CX + Math.cos(a) * rr + drift * (k - 5) * 30;
    const y = CY + Math.sin(a) * rr * 0.5 + drift * 120;
    animal(ctx, 'herring', { x, y, length: 62, t: t + k, face: Math.sin(a) > 0 ? 1 : -1, tilt: drift * 1.3 * (k % 2 ? 1 : -1) });
  }
}

function circlers(ctx: CanvasRenderingContext2D, t: number, squeeze: number, slap: number): void {
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + (t - T.norway) * 0.55;
    const r = 640 - 220 * squeeze;
    const x = CX + Math.cos(a) * r;
    const y = CY + 120 + Math.sin(a) * 170;
    const face = Math.sin(a) > 0 ? 1 : -1;
    const roll = k === 0 ? slap : 0;
    animal(ctx, 'orca', { x: x - face * 240, y, length: 480, t: t + k, face, tilt: roll * 0.9 - 0.1 });
  }
}

function whack(ctx: CanvasRenderingContext2D, t: number): void {
  const u = (t - T.whack) / 0.6;
  if (u < 0 || u > 1.6) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - u);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(CX, CY, 60 + u * 360, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'WHACK!', { x: CX + 220, y: CY - 160, size: 120 * (1 + 0.3 * Math.max(0, 1 - u * 3)), maxWidth: 800 }, 700, Math.min(1, 1.6 - u), YELLOW_ON_INK);
}

function basket(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.nuggets, Infinity, 0.25);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(1600, 760);
  ctx.scale(ease((t - T.nuggets) / 0.3), ease((t - T.nuggets) / 0.3));
  ctx.fillStyle = '#e3a73b';
  for (let k = 0; k < 7; k++) {
    ctx.beginPath();
    ctx.ellipse(-70 + k * 24, -18 - (k % 2) * 16, 22, 16, k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b5652e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-110, -10);
  ctx.lineTo(110, -10);
  ctx.lineTo(80, 70);
  ctx.lineTo(-80, 70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'FISH NUGGETS', { x: 1600, y: 880, size: 40, maxWidth: 400 }, 700, a, YELLOW_ON_INK);
}

export const CAROUSEL: Scene = {
  from: T.norway - 0.2,
  to: T.step2 - 0.4,
  draw: (ctx, t) => {
    fjord(ctx, t);
    const squeeze = along(t, T.circle - 0.4, T.ball + 1.2);
    const slap = win(t, T.whack - 0.5, T.whack + 0.6, 0.3);
    const stunned = along(t, T.whack + 0.2, T.whack + 2);
    const eaten = Math.floor(10 * along(t, T.stunned + 0.4, T.nuggets));
    circlers(ctx, t, squeeze, slap);
    ball(ctx, t, squeeze, stunned, eaten);
    const gulp = Math.abs(Math.sin((t - T.stunned) * 4)) * win(t, T.stunned + 0.3, T.nuggets, 0.2);
    if (gulp > 0) animal(ctx, 'orca', { x: CX - 120, y: CY + 230, length: 560, t, gulp, tilt: 0.15 });
    whack(ctx, t);
    basket(ctx, t);
    caption(ctx, 'CAROUSEL FEEDING · NORWAY · SIMILA & UGARTE 1993', W / 2 - 80, 1000, ease((t - T.norway) / 0.4), t, T.norway + 0.2, 'REPORTED', 38, 1300);
  },
};
