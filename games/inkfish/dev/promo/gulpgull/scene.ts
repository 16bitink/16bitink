import { INK } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { dab } from '../seal/art/paint';
import { VIDEO } from '../short';
import type { Bubble } from './meal';
import { LOOP_S } from './story';

/**
 * The surface, side-on: a deep afternoon-blue sky over the sea, sunlit water
 * below the waterline in teal deepening to navy, light shafts and motes,
 * the rolling waterline with its bright skin, a translucent wash over
 * whatever is under it, and the splashes, bubbles and the feather. All in
 * screen px; `sea` is the waterline's screen y.
 */

/** The waterline's offset at screen x: a gentle roll, a whole number of times round per loop. */
export function swell(x: number, t: number): number {
  const roll = (2 * Math.PI * t * 3) / LOOP_S;
  return 7 * Math.sin(x * 0.012 + roll) + 3 * Math.sin(x * 0.031 - roll * 2);
}

const CLOUDS = [{ x: 180, y: -520, r: 120 }, { x: 330, y: -560, r: 90 }, { x: 820, y: -700, r: 140 }, { x: 960, y: -660, r: 100 }, { x: 640, y: -300, r: 70 }] as const;

/** The sky and the sea behind everything. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, sea: number, t: number): void {
  const sky = ctx.createLinearGradient(0, sea - 1300, 0, sea);
  sky.addColorStop(0, '#2a5b8f');
  sky.addColorStop(0.6, '#4f86b8');
  sky.addColorStop(1, '#8dbad6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIDEO.width, Math.max(0, sea + 20));
  // Soft painted clouds, drifting slowly (a whole width per loop would show; a few px is enough).
  for (const c of CLOUDS) {
    const x = c.x + 12 * Math.sin((2 * Math.PI * t) / LOOP_S);
    dab(ctx, x, sea + c.y, c.r * 1.6, '226,238,246', 0.45);
    dab(ctx, x + c.r * 0.6, sea + c.y + 10, c.r * 1.2, '240,246,250', 0.4);
  }
  dab(ctx, 900, sea - 1050, 320, '255,244,214', 0.35);
  const water = ctx.createLinearGradient(0, sea, 0, sea + 1500);
  water.addColorStop(0, '#2f7f9c');
  water.addColorStop(0.3, '#1d5c7e');
  water.addColorStop(1, '#0b2442');
  ctx.fillStyle = water;
  ctx.fillRect(0, Math.max(0, sea - 20), VIDEO.width, VIDEO.height);
  drawShafts(ctx, sea, t);
}

/** Light shafts slanting down from the surface, swaying. */
function drawShafts(ctx: CanvasRenderingContext2D, sea: number, t: number): void {
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 190 + 30 * Math.sin((2 * Math.PI * (t + i)) / LOOP_S);
    const g = ctx.createLinearGradient(0, sea, 0, sea + 900);
    g.addColorStop(0, 'rgba(190,236,240,0.16)');
    g.addColorStop(1, 'rgba(190,236,240,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 26, sea);
    ctx.lineTo(x + 30, sea);
    ctx.lineTo(x + 150, sea + 900);
    ctx.lineTo(x + 40, sea + 900);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function surfacePath(ctx: CanvasRenderingContext2D, sea: number, t: number): void {
  ctx.beginPath();
  ctx.moveTo(-10, VIDEO.height + 10);
  for (let x = -10; x <= VIDEO.width + 10; x += 10) ctx.lineTo(x, sea + swell(x, t));
  ctx.lineTo(VIDEO.width + 10, VIDEO.height + 10);
  ctx.closePath();
}

/** The sea over what is in it: a translucent teal wash, and drifting motes. */
export function drawWash(ctx: CanvasRenderingContext2D, sea: number, t: number): void {
  if (sea > VIDEO.height) return;
  ctx.save();
  surfacePath(ctx, sea, t);
  const g = ctx.createLinearGradient(0, sea, 0, sea + 1200);
  g.addColorStop(0, 'rgba(46,128,156,0.3)');
  g.addColorStop(1, 'rgba(10,34,64,0.5)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  const rng = createRng(5);
  for (let i = 0; i < 40; i++) {
    const x = rng() * VIDEO.width;
    const y = sea + 30 + rng() * 1400 + 20 * Math.sin((2 * Math.PI * (t + i)) / LOOP_S);
    ctx.fillStyle = `rgba(210,240,240,${(0.15 + 0.2 * rng()).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + rng() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The waterline: a bright skin with an ink edge, and a few glints. */
export function drawSurface(ctx: CanvasRenderingContext2D, sea: number, t: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let x = -10; x <= VIDEO.width + 10; x += 10) (x === -10 ? ctx.moveTo(x, sea + swell(x, t)) : ctx.lineTo(x, sea + swell(x, t)));
  ctx.strokeStyle = 'rgba(214,244,248,0.7)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#eaf8fb';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 160 + 40 * Math.sin((2 * Math.PI * (2 * t + i)) / LOOP_S);
    const y = sea + 26 + (i % 3) * 22;
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.quadraticCurveTo(x, y - 6, x + 26, y);
    ctx.stroke();
  }
  ctx.restore();
}

const DROPS = (() => {
  const rng = createRng(47);
  return Array.from({ length: 22 }, (_, k) => ({ angle: ((k + rng()) / 22 - 0.5) * 1.7, speed: 560 + rng() * 620, r: 5 + rng() * 9 }));
})();
const GRAVITY = 2600;
const SPLASH_S = 1.3;
const JETS = 13;

/** A painted splash at screen x, `since` s after the fish broke the surface: a crown of water and flung drops. */
export function drawSplash(ctx: CanvasRenderingContext2D, x: number, sea: number, since: number, size: number): void {
  if (since < 0 || since > SPLASH_S) return;
  const fade = 1 - Math.max(0, (since - 0.7) / (SPLASH_S - 0.7));
  const lift = 210 * size * Math.sin(Math.PI * Math.min(1, since / 0.7)) ** 0.7;
  const spread = 110 * size * (1 + 0.8 * since);
  ctx.save();
  ctx.globalAlpha = fade;
  // The crown: spikes of water thrown up round where it went through, leaning out, rising then falling back.
  for (let i = 0; i < JETS; i++) {
    const u = i / (JETS - 1) - 0.5;
    const h = lift * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.7))) * (1 - 0.5 * Math.abs(u));
    const foot = x + u * spread * 2.2;
    const lean = u * 1.1;
    const w = (16 + 10 * Math.abs(Math.cos(i * 1.9))) * size;
    const g = ctx.createLinearGradient(0, sea - h, 0, sea);
    g.addColorStop(0, 'rgba(252,254,255,0.95)');
    g.addColorStop(1, 'rgba(176,222,234,0.7)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(foot - w, sea + 6);
    ctx.quadraticCurveTo(foot - w * 0.3 + lean * h * 0.3, sea - h * 0.6, foot + lean * h, sea - h);
    ctx.quadraticCurveTo(foot + w * 0.3 + lean * h * 0.4, sea - h * 0.5, foot + w, sea + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  for (const d of DROPS) {
    const vx = Math.sin(d.angle) * d.speed * size;
    const vy = -Math.cos(d.angle) * d.speed * size;
    const px = x + vx * since;
    const py = sea + vy * since + 0.5 * GRAVITY * since * since;
    if (py > sea + 6) continue;
    const r = d.r * size * (1 - (0.4 * since) / SPLASH_S);
    ctx.fillStyle = 'rgba(244,251,253,0.95)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 1.25, Math.atan2(vy + GRAVITY * since, vx) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,90,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Foam ring where it went through.
  ctx.fillStyle = 'rgba(240,250,252,0.85)';
  for (let i = 0; i < 9; i++) {
    const u = i / 8 - 0.5;
    ctx.beginPath();
    ctx.ellipse(x + u * spread * 2.2, sea + 6 + 4 * Math.sin(i * 2.1), 22 * size, 9 * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBubbles(ctx: CanvasRenderingContext2D, bubbles: readonly Bubble[], toScreen: (x: number, y: number) => { x: number; y: number }, zoom: number): void {
  ctx.save();
  for (const b of bubbles) {
    const p = toScreen(b.x, b.y);
    const r = b.r * zoom;
    ctx.globalAlpha = b.alpha;
    ctx.fillStyle = 'rgba(200,240,246,0.25)';
    ctx.strokeStyle = 'rgba(226,250,252,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.35, p.y - r * 0.35, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The small grey feather: a curved quill and a soft vane, a touch of white at its root. */
export function drawGreyFeather(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, len: number, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
  g.addColorStop(0, '#eef2f5');
  g.addColorStop(0.35, '#b4c1cd');
  g.addColorStop(1, '#94a4b4');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.bezierCurveTo(-len * 0.2, -len * 0.3, len * 0.3, -len * 0.22, len / 2, -len * 0.02);
  ctx.bezierCurveTo(len * 0.25, len * 0.16, -len * 0.2, len * 0.18, -len / 2, 0);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = alpha * 0.7;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-len * 0.62, len * 0.02);
  ctx.quadraticCurveTo(0, -len * 0.06, len / 2, -len * 0.02);
  ctx.stroke();
  ctx.restore();
}
