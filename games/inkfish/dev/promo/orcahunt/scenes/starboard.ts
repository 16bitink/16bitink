import { INK, PAPER } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawSurface } from '../sea';
import { drawFin, drawFoam, drawStopwatch } from '../shapes';
import { T } from '../timeline';
import { chip, ease, win, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, noteCard, sea, W, type Scene } from './kit';

/**
 * Step 6's spectacle, no gore: Starboard's fin circles a young great
 * white's shadow alone, a stopwatch runs, his shadow dives under, and we cut
 * away to the stopwatch stopping at ~2:00 (a microwave dings); then he
 * glides past the research boat with a menu card that only says LIVER.
 * Then Gansbaai: the bay's shark fins sink one by one, the pin greys out,
 * bronze whalers move in, "Fear at the top", a NO GREAT WHITES sign, and a
 * wave rolls up the beach.
 */

const SURF = 300;

function duel(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'cape', t);
  drawSurface(ctx, SURF, t);
  const spiral = along(t, T.describe, T.over6);
  animal(ctx, 'greatWhite', { x: 760 + 80 * Math.sin(t * 0.4), y: 700, length: 620, t, alpha: 0.55 });
  const a = (t - T.describe) * (1.6 + spiral * 2.2);
  const r = 560 - 380 * spiral;
  const fx = 1000 + Math.cos(a) * r;
  const dive = along(t, T.over6 - 1.2, T.over6 - 0.2);
  drawFin(ctx, fx, SURF + 4 + dive * 120, 130 * (1 - dive), Math.sin(a) > 0 ? -1 : 1);
  if (dive > 0) animal(ctx, 'orca', { x: 1180 - 300 * dive, y: 820 - 60 * dive, length: 900, t, alpha: 0.5 * dive, tilt: -0.2 });
  drawText(ctx, 'STARBOARD · ONE MALE · ALONE', { x: fx, y: SURF - 170, size: 36, maxWidth: 600 }, 700, win(t, T.starboard, T.over6 - 0.8, 0.3), YELLOW_ON_INK);
  drawStopwatch(ctx, 1740, 520, 80, (t - T.starboard) / 6, ease((t - T.starboard) / 0.3));
  caption(ctx, 'MOSSEL BAY · TOWNER ET AL. 2024', W / 2, 1010, 1, t, 0, undefined, 34);
}

function microwave(ctx: CanvasRenderingContext2D, t: number, x: number, y: number): void {
  const a = win(t, T.burrito, Infinity, 0.25);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#e9e5dc';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(x - 140, y - 90, 280, 180, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a3440';
  ctx.fillRect(x - 120, y - 70, 170, 140);
  ctx.restore();
  drawText(ctx, 'DING!', { x: x + 30, y: y - 130, size: 52, maxWidth: 260 }, 700, a * ease((t - T.burrito - 0.4) / 0.2), YELLOW_ON_INK);
}

function stopped(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'cape', t);
  const run = Math.min(1, (t - T.over6) / 1.2);
  drawStopwatch(ctx, 760, 520, 230, run * (2 / 12), 1);
  drawText(ctx, '~2:00', { x: 760, y: 840, size: 110, maxWidth: 500 }, 700, ease((t - T.over6 - 1.2) / 0.2), YELLOW_ON_INK);
  caption(ctx, "PRESS: 'ABOUT TWO MINUTES'", 760, 950, ease((t - T.over6 - 1.4) / 0.3), t, T.over6 + 1.4, 'REPORTED', 40);
  microwave(ctx, t, 1420, 520);
}

function boat(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'cape', t);
  drawSurface(ctx, 560, t);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1150, 520);
  ctx.lineTo(1650, 520);
  ctx.lineTo(1600, 600);
  ctx.lineTo(1190, 600);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(1300, 440, 180, 80);
  ctx.strokeRect(1300, 440, 180, 80);
  drawText(ctx, 'RESEARCH BOAT', { x: 1400, y: 400, size: 32, maxWidth: 400 }, 700, 1, YELLOW_ON_INK);
  const x = 2000 - 1500 * along(t, T.boat6 - 0.3, T.second);
  drawFin(ctx, x, 566, 140, -1);
  drawText(ctx, 'STARBOARD', { x, y: 400, size: 34, maxWidth: 300 }, 700, 1, YELLOW_ON_INK);
  const liver = ease((t - T.liver) / 0.3);
  noteCard(ctx, { x: x - 170, y: 700, w: 340, h: 120 }, liver, ['MENU: LIVER']);
  caption(ctx, 'LIVER CARRIED PAST THE BOAT', W / 2, 1010, liver, t, T.liver, 'MEASURED', 38);
}

export const STARBOARD: Scene = {
  from: T.describe - 0.2,
  to: T.second - 0.2,
  draw: (ctx, t) => (t < T.over6 ? duel(ctx, t) : t < T.boat6 - 0.3 ? stopped(ctx, t) : boat(ctx, t)),
};

// ---------------------------------------------------------------- Gansbaai

const BAY = 470;

export function bay(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'cape', t);
  drawSurface(ctx, BAY, t);
  ctx.fillStyle = '#d9c08a';
  ctx.beginPath();
  ctx.moveTo(W, BAY - 40);
  ctx.lineTo(1500, BAY + 10);
  ctx.quadraticCurveTo(1300, 760, 1240, 1080);
  ctx.lineTo(W, 1080);
  ctx.closePath();
  ctx.fill();
  const wave = along(t, T.onBeach - 0.4, T.onBeach + 1.2);
  if (wave > 0 && wave < 1) drawFoam(ctx, 1500 + 260 * wave, BAY + 20 - 80 * wave, 200, wave, 3);
}

export function fins(ctx: CanvasRenderingContext2D, t: number): void {
  for (let k = 0; k < 9; k++) {
    const sink = along(t, T.gansbaai + k * 0.25, T.gansbaai + k * 0.25 + 0.9);
    const x = 140 + k * 140 + 40 * Math.sin(t * 0.7 + k);
    drawFin(ctx, x, BAY + 6 + sink * 90, 80 * (1 - sink), k % 2 ? 1 : -1, 1 - sink, '#5f6f7a');
  }
}

export function sign(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.chased6, Infinity, 0.25);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(1640, BAY - 240, 14, 240);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = '#d8312b';
  ctx.lineWidth = 8;
  ctx.fillRect(1500, BAY - 330, 300, 120);
  ctx.strokeRect(1500, BAY - 330, 300, 120);
  ctx.restore();
  drawText(ctx, 'NO GREAT WHITES', { x: 1650, y: BAY - 270, size: 38, maxWidth: 270 }, 700, a, { fill: '#d8312b', halo: PAPER });
}

export const GANSBAAI: Scene = {
  from: T.earlier - 0.2,
  to: T.step7 - 0.3,
  draw: (ctx, t) => {
    bay(ctx, t);
    fins(ctx, t);
    const bronze = along(t, T.bronze - 0.3, T.bronze + 2.5);
    for (let k = 0; k < 3; k++) if (bronze > 0) animal(ctx, 'bronzeWhaler', { x: W + 100 - 1500 * bronze + k * 260, y: 700 + k * 90, length: 420, t: t + k });
    chip(ctx, 'GANSBAAI · SOUTH AFRICA', 60, 380, ease((t - T.gansbaai) / 0.3), t > T.vanished);
    caption(ctx, 'WHITE SHARKS GONE FOR 2.5 YEARS · TOWNER ET AL. 2022', W / 2 - 100, 1010, win(t, T.vanished, T.bronze - 0.2, 0.3), t, T.vanished, 'MEASURED', 38);
    caption(ctx, 'BRONZE WHALERS MOVED IN', W / 2 - 200, 1010, win(t, T.bronze, T.fear - 0.2, 0.3), t, T.bronze, 'MEASURED', 44);
    noteCard(ctx, { x: 520, y: 140, w: 700, h: 150 }, win(t, T.fear, T.chased6 + 1, 0.3), ["'FEAR AT THE TOP' · 2022", 'TOWNER ET AL. · AFR. J. MAR. SCI.'], 52);
    sign(ctx, t);
  },
};
