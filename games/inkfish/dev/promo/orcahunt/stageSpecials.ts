import { drawText } from '../swallowyou/text';
import { animals } from './art/roster';
import { GROUND_Y, toScreen, type Camera } from './camera';
import type { Layout } from './facts';
import { ORCA_M, STEPS, YOU_M } from './ladder';
import { drain } from './sea';
import { drawBack, drawShield } from './shapes';
import { T } from './timeline';
import { ease, INK, win, YELLOW, YELLOW_ON_INK } from './ui';

/**
 * The stage's one-off beats, each on its word: the bright line at your
 * height ("from here on, everything is bigger than you"), the shark's tail
 * crossing the frame, the blubbery shadow, the sofa outline, the half-orca
 * bracket, the pelvic circle, the "longer than the hunter" flag, the dark
 * back breaking past the orca, the dive into the canyon's dark, and the
 * pulse on you ("is there anything they DON'T hunt?").
 */

const W = 1920;

function youLine(ctx: CanvasRenderingContext2D, t: number, cam: Camera): void {
  const a = win(t, T.bigger4, T.step5 + 0.6, 0.35);
  if (a <= 0) return;
  const y = toScreen(cam, { x: 0, y: YOU_M }).y;
  const w = W * ease((t - T.bigger4) / 0.6);
  ctx.save();
  ctx.globalAlpha = a * 0.25;
  ctx.fillStyle = YELLOW;
  ctx.fillRect(0, 0, w, y);
  ctx.globalAlpha = a;
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 6;
  ctx.setLineDash([24, 12]);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(w, y);
  ctx.stroke();
  ctx.restore();
}

function sharkTail(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.shark5, T.step6 - 0.2, 0.3);
  if (a <= 0) return;
  const x = W + 200 - 2400 * ease((t - T.shark5) / 2.6);
  ctx.save();
  ctx.globalAlpha = a * 0.85;
  ctx.fillStyle = '#0c1a26';
  ctx.beginPath();
  ctx.moveTo(x, GROUND_Y - 60);
  ctx.quadraticCurveTo(x + 60, GROUND_Y - 120, x + 120, GROUND_Y - 230);
  ctx.quadraticCurveTo(x + 110, GROUND_Y - 120, x + 150, GROUND_Y - 40);
  ctx.quadraticCurveTo(x + 110, GROUND_Y - 20, x + 90, GROUND_Y + 40);
  ctx.quadraticCurveTo(x + 50, GROUND_Y - 30, x, GROUND_Y - 60);
  ctx.fill();
  ctx.restore();
}

function blubber(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.next7, T.step8 + 0.4, 0.3);
  if (a <= 0) return;
  const u = ease((t - T.next7) / 1.2);
  const flop = Math.abs(Math.sin((t - T.next7) * 6)) * 30 * (1 - u);
  ctx.save();
  ctx.globalAlpha = a * 0.6;
  ctx.fillStyle = '#071019';
  ctx.beginPath();
  ctx.ellipse(W + 300 - 700 * u, GROUND_Y - 140 - flop, 520, 150, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sofa(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout): void {
  const a = win(t, T.sofa, T.halfOrca, 0.2);
  if (a <= 0) return;
  const p = toScreen(cam, l.prey);
  const len = l.preyLen * cam.scale;
  const h = animals().elephantSeal.depth * len;
  const x = p.x + len * 0.12;
  const y = p.y - h * 0.55;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.roundRect(x, y + h * 0.25, len * 0.76, h * 0.6, 20);
  ctx.roundRect(x + len * 0.06, y - h * 0.15, len * 0.64, h * 0.45, 16);
  ctx.roundRect(x - len * 0.04, y + h * 0.1, len * 0.1, h * 0.7, 14);
  ctx.roundRect(x + len * 0.7, y + h * 0.1, len * 0.1, h * 0.7, 14);
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'SOFA?', { x: x + len * 0.38, y: y - h * 0.3, size: 48, maxWidth: 300 }, 700, a, YELLOW_ON_INK);
}

/** A yellow bracket under the orca from its snout to `frac` of its length. */
function bracket(ctx: CanvasRenderingContext2D, cam: Camera, l: Layout, frac: number, a: number, label: string): void {
  if (a <= 0) return;
  const s = toScreen(cam, l.orca);
  const o = animals().orca;
  const y = s.y + (o.depth - o.top) * ORCA_M * cam.scale + 10;
  const w = frac * ORCA_M * cam.scale * ease(a * 1.5);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(s.x, y - 12);
  ctx.lineTo(s.x, y);
  ctx.lineTo(s.x + w, y);
  ctx.lineTo(s.x + w, y - 12);
  ctx.stroke();
  ctx.restore();
  drawText(ctx, label, { x: s.x + w + 80, y, size: 34, maxWidth: 220 }, 700, a, YELLOW_ON_INK);
}

function pelvic(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout): void {
  const a = win(t, T.pelvic, T.youngster + 0.5, 0.3);
  if (a <= 0) return;
  const p = toScreen(cam, l.prey);
  const len = l.preyLen * cam.scale;
  const x = p.x + len * 0.62;
  const y = p.y + len * 0.06;
  const r = len * 0.09 * (1 + 0.08 * Math.sin(t * 5));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 6;
  ctx.fillStyle = 'rgba(255,207,51,0.18)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function flag(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout): void {
  const a = win(t, T.firstPrey, STEPS[11]!.from + 0.5, 0.3);
  if (a <= 0) return;
  const x = toScreen(cam, { x: l.prey.x + ORCA_M, y: 0 }).x;
  const top = GROUND_Y - 380 * ease((t - T.firstPrey) / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, GROUND_Y + 14);
  ctx.lineTo(x, top);
  ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k % 2 ? YELLOW : '#d8312b';
    ctx.fillRect(x + k * 30, top, 30, 56);
  }
  ctx.restore();
  drawText(ctx, '25 FT (7.6 M) · LONGER THAN THE HUNTER', { x: x + 140, y: top + 28, size: 36, maxWidth: 640, left: true }, 700, a, YELLOW_ON_INK);
}

/** The whale-shark step's teasers: a shield on the grown ghost, then a long back sliding past the orca. */
function teasers10(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout): void {
  const sh = win(t, T.armor, T.longer10 - 0.3, 0.25);
  if (sh > 0) {
    const p = toScreen(cam, l.prey);
    drawShield(ctx, Math.min(W - 80, p.x + 6.5 * cam.scale), p.y - 1.6 * cam.scale, 60 * ease((t - T.armor) / 0.3), sh);
  }
  const back = win(t, T.longer10, T.step11, 0.3);
  if (back > 0) drawBack(ctx, W + 100 - 2600 * ease((t - T.longer10) / 2.2), 120, 1400, back);
}

function youPulse(ctx: CanvasRenderingContext2D, t: number, cam: Camera): void {
  const a = win(t, T.dontHunt, T.lookAgain + 0.4, 0.3);
  if (a <= 0) return;
  const c = toScreen(cam, { x: 0.22, y: YOU_M / 2 });
  for (let k = 0; k < 3; k++) {
    const u = ((t - T.dontHunt) * 0.8 + k / 3) % 1;
    ctx.save();
    ctx.globalAlpha = a * (1 - u);
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 30 + u * 160, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawSpecials(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout): void {
  youLine(ctx, t, cam);
  sharkTail(ctx, t);
  blubber(ctx, t);
  sofa(ctx, t, cam, l);
  bracket(ctx, cam, l, 0.52, win(t, T.halfOrca, T.females, 0.3), '0.52');
  pelvic(ctx, t, cam, l);
  flag(ctx, t, cam, l);
  teasers10(ctx, t, cam, l);
  drain(ctx, win(t, T.until2019, STEPS[11]!.from + 2, 0.8) * 0.7);
  youPulse(ctx, t, cam);
}
