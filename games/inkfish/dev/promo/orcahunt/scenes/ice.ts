import { drawText } from '../../swallowyou/text';
import { drawHuntCard } from '../hud';
import { drain, drawWater, TINTS } from '../sea';
import { drawFin, drawFoam, drawHeart, drawOrcaTop } from '../shapes';
import { T } from '../timeline';
import { chip, ease, INK_ON_PAPER, PAPER, PAPER_ON_INK, stamp, win, YELLOW, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, noteCard, W, H, type Scene } from './kit';

/**
 * The bonus hunt, the mid-video peak: wave-washing in Antarctica, a new
 * picture every ~10 s. The sand turns to cracking pack ice; a Weddell seal
 * dozes on a floe ("SAFE?"); five orcas swing into a line (from above); the
 * line charges, dives, and its wake rolls into one wave over the floe; the
 * seal splashes off the far edge and we cut to the empty, rocking floe;
 * then the counted numbers (Pitman & Durban 2011) and the favourite.
 * No counter here: the Weddell seal's size isn't in our sources.
 */

const SURF = 560;
const FLOE = { x: 1180, w: 520 };

/** The surface's height at x with a wave of `amp` px centred at wx. */
const surfY = (x: number, t: number, wx: number, amp: number): number => SURF + 6 * Math.sin(x * 0.01 + t * 1.6) - amp * Math.exp(-(((x - wx) / 220) ** 2));

function side(ctx: CanvasRenderingContext2D, t: number, wx: number, amp: number, seal: { x: number; y: number; tilt: number } | null): void {
  const sky = ctx.createLinearGradient(0, 0, 0, SURF);
  sky.addColorStop(0, '#9cc9e6');
  sky.addColorStop(1, '#eaf6fb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURF);
  drawWater(ctx, TINTS.ice, t, t * 30, SURF - 40);
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, surfY(x, t, wx, amp));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, surfY(x, t, wx, amp));
  ctx.stroke();
  const rock = 0.04 * Math.sin(t * 2.2) + (amp > 0 ? -0.1 * Math.exp(-(((FLOE.x + FLOE.w / 2 - wx) / 300) ** 2)) * (amp / 160) : 0);
  const fy = surfY(FLOE.x + FLOE.w / 2, t, wx, amp);
  ctx.save();
  ctx.translate(FLOE.x + FLOE.w / 2, fy);
  ctx.rotate(rock);
  ctx.fillStyle = '#f6fcff';
  ctx.strokeStyle = '#9fc4da';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-FLOE.w / 2, -28);
  ctx.lineTo(FLOE.w / 2, -34);
  ctx.lineTo(FLOE.w / 2 - 30, 40);
  ctx.lineTo(-FLOE.w / 2 + 20, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (seal) animal(ctx, 'weddell', { x: seal.x - FLOE.x - FLOE.w / 2, y: seal.y - 30, length: 300, t, tilt: seal.tilt });
  ctx.restore();
  [200, 520, 1820].forEach((x, k) => {
    ctx.fillStyle = '#eef8fc';
    ctx.fillRect(x - 70, surfY(x, t, wx, amp) - 14 - k * 2, 140 + k * 20, 26);
  });
}

function crack(ctx: CanvasRenderingContext2D, t: number): void {
  const white = along(t, T.notBeach, T.notBeach + 1.2);
  drawWater(ctx, TINTS.blue, t, 0);
  ctx.fillStyle = `rgba(246,252,255,${white})`;
  ctx.fillRect(0, 0, W, H);
  const c = along(t, T.onIce, T.onIce + 0.6);
  ctx.strokeStyle = '#2a6f9e';
  ctx.lineWidth = 8;
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9 + 0.3;
    ctx.beginPath();
    ctx.moveTo(960, 540);
    ctx.lineTo(960 + Math.cos(a) * 1200 * c, 540 + Math.sin(a) * 800 * c + 60 * Math.sin(k * 3));
    ctx.stroke();
  }
  drawText(ctx, 'ANTARCTICA', { x: 960, y: 540 - 160 * ease((t - T.wave8) / 0.6), size: 100, maxWidth: 1200 }, 700, ease((t - T.onIce) / 0.4), PAPER_ON_INK);
}

function topDown(ctx: CanvasRenderingContext2D, t: number): void {
  drawWater(ctx, TINTS.ice, t, 0);
  ctx.fillStyle = '#f6fcff';
  ctx.beginPath();
  ctx.moveTo(1400, 300);
  ctx.lineTo(1760, 340);
  ctx.lineTo(1720, 760);
  ctx.lineTo(1380, 720);
  ctx.closePath();
  ctx.fill();
  animal(ctx, 'weddell', { x: 1500, y: 520, length: 200, t, alpha: 0.9 });
  const u = along(t, T.lineUp - 0.3, T.lineUp + 1.6);
  for (let k = 0; k < 5; k++) {
    const sx = 300 + k * 120;
    const sy = 200 + ((k * 211) % 600);
    drawOrcaTop(ctx, sx + (500 - sx) * u * 0.6, sy + (300 + k * 120 - sy) * u, 230, 0, t + k);
  }
  caption(ctx, 'PACK-ICE ORCAS · ANTARCTICA · SIDE BY SIDE', W / 2, 1000, 1, t, 0, undefined, 40);
}

function charge(ctx: CanvasRenderingContext2D, t: number): void {
  const run = along(t, T.swimAt - 0.3, T.wave);
  const dive = along(t, T.wave - 0.8, T.wave - 0.2);
  const wx = 300 + 1100 * along(t, T.wave - 0.6, T.sweeps + 0.8);
  const amp = 170 * ease((t - T.wave + 0.8) / 0.6) * (1 - ease((t - T.knocks) / 1));
  const sweep = along(t, T.sweeps, T.knocks + 0.4);
  const off = along(t, T.knocks, T.knocks + 0.7);
  const seal = off >= 1 ? null : { x: FLOE.x + 200 + 280 * sweep + 120 * off, y: 90 * off * off, tilt: -0.4 * off };
  side(ctx, t, wx, amp, seal);
  for (let k = 0; k < 5; k++) drawFin(ctx, 80 + 800 * run + k * 90 - k * 40 * run, SURF + 4 + dive * 110, 120 * (1 - dive), 1, 1 - dive);
  if (dive > 0) for (let k = 0; k < 3; k++) animal(ctx, 'orca', { x: 900 + k * 60, y: SURF + 170 + k * 60, length: 440, t: t + k, face: 1, alpha: dive * 0.8 });
  if (off > 0.6) drawFoam(ctx, FLOE.x + FLOE.w + 40, SURF, 240, along(t, T.knocks + 0.4, T.knocks + 1.6), 4);
  drawText(ctx, 'WAVE!', { x: wx, y: SURF - 280, size: 110, maxWidth: 500 }, 700, win(t, T.wave, T.sweeps + 0.6, 0.2), YELLOW_ON_INK);
}

function afterWash(ctx: CanvasRenderingContext2D, t: number): void {
  side(ctx, t, -999, 0, null);
  noteCard(ctx, { x: 560, y: 140, w: 800, h: 150 }, win(t, T.described, T.counted - 0.2, 0.3), ['DESCRIBED 2008', 'VISSER ET AL. · MAR. MAMM. SCI.'], 52);
  stamp(ctx, 'REPORTED', 1290, 150, t, T.described + 0.5, win(t, T.described, T.counted - 0.2, 0.3), 30, 0.1);
}

const TALLY: readonly (readonly [keyof typeof T, string])[] = [
  ['hours', '75.4 HOURS WATCHED'],
  ['attacks', '22 ATTACKS · 120 WAVES'],
  ['fourWaves', '~4.1 WAVES PER SUCCESS'],
  ['halfHour', '~30 MIN PER ATTACK (MEAN 30.4)'],
  ['washed', '12 OF 14 KILLS WASHED OFF THE ICE (86%)'],
];

function tally(ctx: CanvasRenderingContext2D, t: number): void {
  side(ctx, t, -999, 0, null);
  drain(ctx, 0.5);
  const a = ease((t - T.counted) / 0.3);
  const shown = TALLY.reduce((n, [cue], k) => n + (k === 0 ? 1 : ease((t - T[cue] + 0.2) / 0.3)), 0);
  noteCard(ctx, { x: 360, y: 110, w: 1200, h: 190 + 120 * shown }, a, ['PITMAN & DURBAN 2011 · THEY COUNTED']);
  stamp(ctx, 'MEASURED', 1400, 150, t, T.counted + 0.5, a, 32, 0.08);
  TALLY.forEach(([cue, line], k) => {
    const u = ease((t - T[cue]) / 0.25);
    drawText(ctx, line, { x: 960, y: 270 + k * 120, size: 58, maxWidth: 1100 }, 700, a * u, INK_ON_PAPER);
  });
}

function favourite(ctx: CanvasRenderingContext2D, t: number): void {
  drawWater(ctx, TINTS.ice, t, 0);
  const a = ease((t - T.weddell) / 0.3);
  const bar = (y: number, frac: number, label: string, at: number, colour: string): void => {
    const u = ease((t - at) / 0.8);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(6,16,28,0.6)';
    ctx.fillRect(160, y, 1300, 110);
    ctx.fillStyle = colour;
    ctx.fillRect(160, y, 1300 * frac * u, 110);
    ctx.restore();
    caption(ctx, label, 810, y - 40, a * ease((t - at) / 0.3), t, at, 'MEASURED', 44, 1200);
  };
  bar(330, 0.15, 'WEDDELL SEALS: 15% OF 365 SEALS ON THE ICE', T.weddell + 0.3, PAPER);
  bar(640, 14 / 15, 'WEDDELL SEALS: 14 OF 15 IDENTIFIED KILLS', T.fourteen8, YELLOW);
  animal(ctx, 'weddell', { x: 1530, y: 860, length: 300, t, alpha: a });
  drawHeart(ctx, 1700, 760, 70 * ease((t - T.favorite) / 0.3), ease((t - T.favorite) / 0.2));
  const dark = along(t, T.afraid - 0.2, T.afraid + 0.8);
  drain(ctx, dark);
  if (dark > 0) animal(ctx, 'pilot', { x: W + 200 - 2600 * along(t, T.afraid, T.game), y: 560, length: 1500, t, alpha: dark });
}

export const ICE: Scene = {
  from: T.notBeach,
  to: T.game - 0.2,
  draw: (ctx, t) => {
    if (t < T.antarctica) crack(ctx, t);
    else if (t < T.lineUp) {
      side(ctx, t, -999, 0, { x: FLOE.x + 200, y: 0, tilt: 0 });
      drawText(ctx, 'SAFE?', { x: FLOE.x + 260, y: SURF - 170, size: 64, maxWidth: 300 }, 700, win(t, T.safe, T.lineUp, 0.25), YELLOW_ON_INK);
      chip(ctx, 'ANTARCTICA · PACK ICE', 60, 200, ease((t - T.antarctica) / 0.3));
    } else if (t < T.swimAt - 0.2) topDown(ctx, t);
    else if (t < T.described) charge(ctx, t);
    else if (t < T.counted) afterWash(ctx, t);
    else if (t < T.weddell - 0.2) tally(ctx, t);
    else favourite(ctx, t);
    drawHuntCard(ctx, t, 1, 'BONUS HUNT · SIZE: NOT SOURCED');
  },
};
