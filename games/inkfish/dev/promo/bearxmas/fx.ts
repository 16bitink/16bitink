import { INK } from '../../../src/art/pen';
import { clamp01 } from '../short';
import { H, HEAP, heavySnowAt, LOOP_S, POOF_S, POOFS, W, wrap } from './story';

/**
 * Effects drawn in code, pure functions of loop time and seeded: the wish poof (bearfish's sparkly smoke, here with
 * gold sleigh-bell sparkles), falling snow (light flakes all the time, a heavy fall after the first wish), the heap
 * falling on him and bursting, and the snow flying off when he shakes.
 */

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, fillStyle = '#fff3b8'): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.fillStyle = fillStyle;
  ctx.strokeStyle = 'rgba(160, 110, 20, 0.7)';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.28;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** One puff of smoke (or of snow): a soft blob with a broken ink rim. */
export function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, seed: number, cold = false): void {
  if (alpha <= 0 || r <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, cold ? 'rgba(255,255,255,0.98)' : 'rgba(255, 253, 244, 0.95)');
  g.addColorStop(0.55, cold ? 'rgba(236,243,250,0.85)' : 'rgba(244, 236, 218, 0.8)');
  g.addColorStop(1, cold ? 'rgba(206,220,236,0)' : 'rgba(226, 214, 190, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = alpha * 0.16;
  ctx.lineWidth = 2;
  const a0 = hash(seed) * Math.PI * 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, a0, a0 + Math.PI * (0.6 + hash(seed + 1) * 0.6));
  ctx.stroke();
  ctx.restore();
}

const smoothFade = (u: number): number => clamp01((u - 0.45) / 0.55) ** 1.5;

/** How much the smoke of a poof covers its centre at t (0..1). */
export const poofCover = (time: number, p: number): number => {
  const u = (wrap(time) - p) / POOF_S;
  return u < 0 || u > 1 ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u * 0.6);
};

export function drawPoofs(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  POOFS.forEach((p, n) => {
    const u = (t - p.t) / POOF_S;
    if (u < 0 || u > 1) return;
    const grow = 1 - (1 - u) ** 3;
    const fade = 1 - smoothFade(u);
    for (let i = 0; i < 24; i++) {
      const seed = n * 100 + i;
      const a = (i / 24) * Math.PI * 2 + hash(seed) * 0.5;
      const reach = (120 + hash(seed + 7) * 240) * p.k;
      const r = (70 + hash(seed + 3) * 90) * (0.45 + 0.75 * grow) * p.k;
      puff(ctx, p.x + Math.cos(a) * reach * grow, p.y + Math.sin(a) * reach * grow * 0.85 - 60 * u, r, 0.92 * fade, seed);
    }
    puff(ctx, p.x, p.y - 30 * u, 210 * (0.4 + 0.8 * grow) * p.k, 0.95 * fade * (1 - u), n * 100 + 99);
    for (let i = 0; i < 26; i++) {
      const seed = n * 200 + i;
      const a = hash(seed) * Math.PI * 2;
      const reach = (220 + hash(seed + 5) * 330) * grow * p.k;
      const twinkle = 0.6 + 0.4 * Math.sin(u * 30 + i);
      // gold and red sparkles: a sleigh-bell wish
      const colour = i % 5 === 0 ? '#ffb2a0' : '#fff3b8';
      star(ctx, p.x + Math.cos(a) * reach, p.y + Math.sin(a) * reach - 80 * u, (14 + hash(seed + 2) * 20) * twinkle * Math.sqrt(p.k), clamp01(1.4 - u * 1.4), colour);
    }
  });
}

// ------------------------------------------------------------------ snowfall

interface Flake {
  readonly x: number;
  readonly y0: number;
  readonly r: number;
  readonly laps: number;
  readonly sway: number;
  readonly phase: number;
}
const flakes = (n: number, seed: number, r0: number, r1: number, laps: readonly number[]): Flake[] =>
  Array.from({ length: n }, (_, i) => ({
    x: hash(seed + i * 3.1) * (W + 80) - 40,
    y0: hash(seed + i * 7.3),
    r: r0 + (r1 - r0) * hash(seed + i * 1.7) ** 2,
    laps: laps[i % laps.length]!,
    sway: 10 + 26 * hash(seed + i * 5.9),
    phase: hash(seed + i * 9.1) * Math.PI * 2,
  }));
/** Falls a whole number of screen heights a loop, so it loops. */
const LIGHT = flakes(44, 11, 2.5, 6.5, [1, 2, 2, 3]);
const HEAVY_FAR = flakes(110, 47, 3, 7, [3, 4, 4, 5]);
const HEAVY_NEAR = flakes(60, 83, 6, 13, [4, 5, 6]);

function drawFlakes(ctx: CanvasRenderingContext2D, list: readonly Flake[], t: number, alpha: number, rim: boolean): void {
  if (alpha <= 0.01) return;
  const span = H + 60;
  ctx.save();
  for (const f of list) {
    const y = ((f.y0 + (f.laps * t) / LOOP_S) % 1) * span - 30;
    const x = f.x + f.sway * Math.sin((2 * Math.PI * 2 * f.laps * t) / LOOP_S + f.phase);
    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, Math.PI * 2);
    ctx.fill();
    if (rim && f.r > 6) {
      ctx.globalAlpha = alpha * 0.35;
      ctx.strokeStyle = '#6f8296';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Flakes behind the bear (the far, small ones). */
export function drawSnowBehind(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  drawFlakes(ctx, LIGHT, t, 0.85, false);
  drawFlakes(ctx, HEAVY_FAR, t, heavySnowAt(t), false);
}
/** Big flakes in front of everything but the words. */
export function drawSnowFront(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  drawFlakes(ctx, HEAVY_NEAR, t, heavySnowAt(t), true);
}

// ------------------------------------------------------------------ the heap and the shake

/** A lumpy mass of snow: overlapping round lumps under one ink outline (strokes first, fills over them). */
export function drawSnowMass(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, alpha = 1): void {
  if (alpha <= 0.01) return;
  const lumps = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + seed;
    const r = (0.26 + 0.08 * hash(seed + i)) * Math.min(w, h * 1.6);
    return { x: Math.cos(a) * (w / 2 - r * 0.8), y: Math.sin(a) * (h / 2 - r * 0.7), r };
  });
  lumps.push({ x: 0, y: 0, r: Math.min(w, h) * 0.42 });
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  for (const l of lumps) {
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#eef3f8');
  g.addColorStop(1, '#c8d6e6');
  ctx.fillStyle = g;
  for (const l of lumps) {
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r - 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The heap falling out of the poof onto his head: its centre and squash, or null outside the fall. */
export const HEAP_DROP = { x: 556, y0: -260, y1: 690, w: 560, h: 330 } as const;
export function drawHeapFall(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  if (t >= HEAP.fall && t < HEAP.land) {
    const u = (t - HEAP.fall) / (HEAP.land - HEAP.fall);
    const y = HEAP_DROP.y0 + (HEAP_DROP.y1 - HEAP_DROP.y0) * u * u;
    drawSnowMass(ctx, HEAP_DROP.x, y, HEAP_DROP.w * (1 - 0.1 * u), HEAP_DROP.h * (1 + 0.15 * u), 3);
  }
  // the burst as it lands: chunks thrown out sideways
  const age = t - HEAP.land;
  if (age >= 0 && age < 0.7) {
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const vx = side * (380 + hash(i + 300) * 700);
      const vy = -(200 + hash(i + 400) * 650);
      const x = HEAP_DROP.x + side * 120 + vx * age;
      const y = HEAP_DROP.y1 + 60 + vy * age + 1700 * age * age;
      puff(ctx, x, y, (18 + hash(i + 500) * 26) * (1 - age * 0.6), 1 - age / 0.7, i + 600, true);
    }
  }
}

/** The snow flying off as he shakes: clumps thrown out from his head, shoulders and arms, falling away. */
export function drawShakeOff(ctx: CanvasRenderingContext2D, time: number, centre: { readonly x: number; readonly y: number }): void {
  const t = wrap(time);
  if (t < HEAP.shake - 0.05 || t > HEAP.clean + 1) return;
  for (let i = 0; i < 120; i++) {
    const t0 = HEAP.shake + hash(i + 700) * (HEAP.clean - HEAP.shake) * 0.9;
    const age = t - t0;
    if (age < 0 || age > 0.95) continue;
    const a = hash(i + 800) * Math.PI * 2;
    const r0 = 120 + hash(i + 900) * 260;
    const sx = centre.x + Math.cos(a) * r0 * 1.15;
    const sy = centre.y + Math.sin(a) * r0 * 0.9;
    const speed = 500 + hash(i + 1000) * 800;
    const x = sx + Math.cos(a) * speed * age;
    const y = sy + Math.sin(a) * speed * age * 0.7 - 260 * age + 1500 * age * age;
    puff(ctx, x, y, (10 + hash(i + 1100) * 20) * (1 - 0.5 * age), 1 - age / 0.95, i + 1200, true);
  }
}
