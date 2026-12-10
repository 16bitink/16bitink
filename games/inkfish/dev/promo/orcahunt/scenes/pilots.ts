import { INK, PAPER } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawSurface, drawWater, TINTS } from '../sea';
import { drawOrcaTop, drawWhaleTop } from '../shapes';
import { T } from '../timeline';
import { chip, ease, stamp, win, YELLOW } from '../ui';
import { along, animal, caption, noteCard, sea, W, H, type Scene } from './kit';

/**
 * Block 11, what orcas back away from (no ladder step: no sizes in our
 * sources). Off Iceland, long-finned pilot whales chase the orcas; both
 * sides go porpoising; the 68% / 28% pie; a sweat drop; a comment bubble.
 * Then the sperm whales' ring from above (heads in, tails out) with ~35
 * orca fins circling, and a pull-back to a calm surface before anything
 * else is shown.
 */

const SURF = 340;

function chase(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'deep', t);
  drawSurface(ctx, SURF, t, ['#8fb2c9', '#dbe9f0']);
  const go = along(t, T.chased - 0.3, T.chased + 3);
  const leap = (t - T.porpoising) * 2.2;
  const hop = (k: number): number => (t > T.porpoising - 0.3 && t < T.running ? Math.max(0, Math.sin(leap + k)) * 260 : 0);
  const orcaFace = t > T.chased + 0.3 ? -1 : 1;
  for (let k = 0; k < 3; k++) {
    const x = 520 + k * 150 - 700 * go;
    animal(ctx, 'orca', { x: orcaFace === -1 ? x : x + 380, y: SURF + 160 + k * 110 - hop(k), length: 380, t: t + k, face: orcaFace, tilt: hop(k) > 0 ? 0.4 * Math.cos(leap + k) : 0 });
  }
  for (let k = 0; k < 5; k++) {
    const x = 1380 + k * 110 - 900 * go;
    animal(ctx, 'pilot', { x, y: SURF + 140 + (k % 3) * 120 - hop(k + 1.5), length: 330, t: t + k * 1.3, tilt: hop(k + 1.5) > 0 ? -0.4 * Math.cos(leap + k + 1.5) : 0 });
  }
  const sweat = win(t, T.running, T.sperm11, 0.25);
  if (sweat > 0) {
    ctx.save();
    ctx.globalAlpha = sweat;
    ctx.fillStyle = '#8fd3ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    const x = 520 - 700 * go - 60;
    const y = SURF + 90 + ((t * 120) % 40);
    ctx.beginPath();
    ctx.moveTo(x, y - 30);
    ctx.quadraticCurveTo(x + 22, y, x, y + 14);
    ctx.quadraticCurveTo(x - 22, y, x, y - 30);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function pie(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.sixtyEight, T.porpoising - 0.2, 0.3);
  if (a <= 0) return;
  noteCard(ctx, { x: 1060, y: 40, w: 820, h: 270 }, a, ['SELBMANN ET AL. 2022']);
  const cx = 1200;
  const cy = 190;
  const wedge = (from: number, frac: number, colour: string, u: number): void => {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 90, from * Math.PI * 2 - Math.PI / 2, (from + frac * u) * Math.PI * 2 - Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  wedge(0, 0.68, '#3d6fb6', ease((t - T.sixtyEight) / 0.6));
  wedge(0, 0.28, YELLOW, ease((t - T.twentyEight) / 0.6));
  drawText(ctx, '68% ORCAS MOVED AWAY', { x: 1560, y: 150, size: 38, maxWidth: 520 }, 700, a, { fill: '#3d6fb6', halo: PAPER });
  drawText(ctx, '28% FLED AT HIGH SPEED', { x: 1560, y: 210, size: 38, maxWidth: 520 }, 700, a * ease((t - T.twentyEight) / 0.3), { fill: '#9a6b00', halo: PAPER });
  stamp(ctx, 'MEASURED', 1560, 265, t, T.sixtyEight + 0.6, a, 24);
}

function bubble(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.explain, T.sperm11 - 0.1, 0.25);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(820, 120, 360, 150, 30);
  ctx.moveTo(900, 268);
  ctx.lineTo(860, 330);
  ctx.lineTo(960, 268);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, '?', { x: 1000, y: 195, size: 110, maxWidth: 200 }, 700, a, { fill: '#d8312b', halo: PAPER });
}

function ring(ctx: CanvasRenderingContext2D, t: number): void {
  drawWater(ctx, TINTS.deep, t, 0);
  const close = along(t, T.sperm11, T.ring + 1);
  const cx = 960;
  const cy = 560;
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const r = 520 - 330 * close;
    drawWhaleTop(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85, 300, a + Math.PI, 'sperm', 1, t + k);
  }
  for (let k = 0; k < 35; k++) {
    const a = (k / 35) * Math.PI * 2 + (t - T.sperm11) * 0.25;
    const r = 470 + (k % 3) * 40;
    drawOrcaTop(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85, 70, a + Math.PI / 2, t + k, ease((t - T.california11 - (k % 7) * 0.05) / 0.5));
  }
  chip(ctx, '~81 MI (130 KM) OFF CENTRAL CALIFORNIA · OCT 1997', 1060, 60, ease((t - T.california11) / 0.3));
  caption(ctx, '~35 ORCAS vs 9 SPERM WHALES · PITMAN ET AL. 2001', W / 2 - 80, 1010, ease((t - T.california11 - 0.4) / 0.3), t, T.california11, 'REPORTED', 40, 1300);
  drawText(ctx, "ROSETTE · 'MARGUERITE' · HEADS IN, TAILS OUT", { x: W / 2, y: 140, size: 44, maxWidth: 1300 }, 700, ease((t - T.ring) / 0.3), { fill: YELLOW, halo: '#140d02' });
}

function pullBack(ctx: CanvasRenderingContext2D, t: number): void {
  const u = along(t, T.notSave, T.notSave + 1.4);
  drawWater(ctx, TINTS.deep, t, 0);
  drawSurface(ctx, H - u * 760, t, ['#9fd0ee', '#eaf6fb'], 6);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let k = 0; k < 3; k++) {
    const x = 600 + k * 340;
    const y = H - u * 760 - 30 - 40 * Math.abs(Math.sin(t * 1.3 + k));
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const PILOTS: Scene = {
  from: T.iceland - 0.3,
  to: T.backLadder,
  draw: (ctx, t) => {
    if (t < T.sperm11) {
      chase(ctx, t);
      chip(ctx, 'ICELAND · 2007–2020', 60, 960, ease((t - T.iceland) / 0.3));
      drawText(ctx, 'PORPOISING', { x: 960, y: 130, size: 64, maxWidth: 800 }, 700, win(t, T.porpoising, T.running, 0.3), { fill: YELLOW, halo: '#140d02' });
      pie(ctx, t);
      bubble(ctx, t);
    } else if (t < T.notSave) ring(ctx, t);
    else pullBack(ctx, t);
  },
};
