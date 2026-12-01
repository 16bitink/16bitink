import { INK } from '../../../src/art/pen';
import { clamp01 } from '../short';
import { BEAR_X, CLOUD, cloudAt, LOOP_S, POOF_S, POOFS, SPLASHES, WATERLINE, wrap } from './story';

/**
 * Effects drawn in code: the wish poof (sparkly smoke), splashes, ripples round the bear, glints on the river,
 * and the thought cloud that leaves his ear. All pure functions of loop time, seeded, so any frame renders alike.
 */

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Where the smoke of each poof blooms: round his head. */
const POOF_AT = { x: 548, y: 930 } as const;
const PUFFS = 26;
const SPARKS = 26;

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.fillStyle = '#fff3b8';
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

/** One puff of painted smoke: a soft cream blob with a broken ink rim. */
function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, seed: number): void {
  if (alpha <= 0 || r <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255, 253, 244, 0.95)');
  g.addColorStop(0.55, 'rgba(244, 236, 218, 0.8)');
  g.addColorStop(1, 'rgba(226, 214, 190, 0)');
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

/** How much the smoke of the poof at `p` covers its centre at time t (0..1): the pose changes under its peak. */
export const poofCover = (t: number, p: number): number => {
  const u = (t - p) / POOF_S;
  return u < 0 || u > 1 ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u * 0.6);
};

export function drawPoofs(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  POOFS.forEach((p, n) => {
    const u = (t - p) / POOF_S;
    if (u < 0 || u > 1) return;
    const grow = 1 - (1 - u) ** 3;
    const fade = 1 - smoothFade(u);
    for (let i = 0; i < PUFFS; i++) {
      const seed = n * 100 + i;
      const a = (i / PUFFS) * Math.PI * 2 + hash(seed) * 0.5;
      const reach = 120 + hash(seed + 7) * 260;
      const r = (70 + hash(seed + 3) * 90) * (0.45 + 0.75 * grow);
      const x = POOF_AT.x + Math.cos(a) * reach * grow;
      const y = POOF_AT.y + Math.sin(a) * reach * grow * 0.85 - 60 * u;
      puff(ctx, x, y, r, 0.92 * fade, seed);
    }
    puff(ctx, POOF_AT.x, POOF_AT.y - 30 * u, 210 * (0.4 + 0.8 * grow), 0.95 * fade * (1 - u), n * 100 + 99);
    for (let i = 0; i < SPARKS; i++) {
      const seed = n * 200 + i;
      const a = hash(seed) * Math.PI * 2;
      const reach = (220 + hash(seed + 5) * 330) * grow;
      const twinkle = 0.6 + 0.4 * Math.sin(u * 30 + i);
      star(ctx, POOF_AT.x + Math.cos(a) * reach, POOF_AT.y + Math.sin(a) * reach - 80 * u, (14 + hash(seed + 2) * 20) * twinkle, clamp01(1.4 - u * 1.4));
    }
  });
}

const smoothFade = (u: number): number => clamp01((u - 0.45) / 0.55) ** 1.5;

/** Water droplets flying up in arcs and a ring on the surface. */
export function drawSplashes(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  SPLASHES.forEach((s, n) => {
    const age = t - s.t;
    if (age < 0 || age > 0.9) return;
    ctx.save();
    // the ring on the surface
    ctx.globalAlpha = 0.7 * (1 - age / 0.9);
    ctx.strokeStyle = '#fbf8ee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(s.x, WATERLINE + 10, 60 * s.size + 260 * age * s.size, (16 + 60 * age) * s.size, 0, 0, Math.PI * 2);
    ctx.stroke();
    // droplets
    for (let i = 0; i < 22; i++) {
      const seed = n * 50 + i;
      const vx = (hash(seed) - 0.5) * 620 * s.size;
      const vy = -(380 + hash(seed + 1) * 620) * s.size;
      const x = s.x + vx * age;
      const y = WATERLINE + vy * age + 1500 * age * age;
      if (y > WATERLINE + 20) continue;
      const r = (5 + hash(seed + 2) * 9) * s.size;
      ctx.globalAlpha = 0.9 * (1 - age / 0.9);
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#d8ecf2';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.7, r, Math.atan2(vy + 3000 * age, vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

/** Rings that spread from the bear's middle at the waterline, a whole number per loop. */
export function drawRipples(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  const PERIOD = LOOP_S / 8;
  ctx.save();
  ctx.strokeStyle = '#fffaf0';
  for (let k = 0; k < 3; k++) {
    const u = (((t / PERIOD + k / 3) % 1) + 1) % 1;
    ctx.globalAlpha = 0.42 * (1 - u);
    ctx.lineWidth = 4 - 2 * u;
    ctx.beginPath();
    ctx.ellipse(BEAR_X, WATERLINE + 6, 400 + 170 * u, 26 + 30 * u, 0, 0, Math.PI); // the front half: the back is behind him
    ctx.stroke();
  }
  ctx.restore();
}

/** Twinkling sun glints on the river around him. */
export function drawGlints(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  for (let i = 0; i < 26; i++) {
    const x = hash(i + 40) * 1080;
    const y = WATERLINE - 520 + hash(i + 80) * 860;
    const phase = Math.sin((2 * Math.PI * (2 + (i % 4)) * t) / LOOP_S * 3 + i);
    const a = clamp01(phase * 1.6 - 0.8);
    star(ctx, x, y, 7 + hash(i + 9) * 9, a * 0.8);
  }
}

/** A light bulb in a thought cloud, drifting from his ear, then popping into sparkles. */
export function drawThoughtCloud(ctx: CanvasRenderingContext2D, time: number): void {
  const c = cloudAt(time);
  if (!c) return;
  ctx.save();
  if (c.pop > 0) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      star(ctx, c.x + Math.cos(a) * 150 * c.pop, c.y + Math.sin(a) * 120 * c.pop, 18 * (1 - c.pop * 0.5), 1 - c.pop);
    }
    ctx.restore();
    return;
  }
  // An eased scale can dip a hair below zero; arc() throws on a negative radius.
  const k = Math.max(0, c.k);
  if (k <= 0) {
    ctx.restore();
    return;
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#fffdf6';
  // the little trail of bubbles back to the ear
  for (let i = 1; i <= 2; i++) {
    const u = i / 3;
    ctx.beginPath();
    ctx.arc(c.x + (CLOUD.x0 + 20 - c.x) * u * 0.8, c.y + (CLOUD.y0 + 40 - c.y) * u * 0.8 + 50, 14 * k * (1.4 - u), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const bumps: readonly (readonly [number, number, number])[] = [[-70, 10, 62], [0, -24, 78], [72, 8, 60], [-20, 40, 58], [40, 42, 56]];
  ctx.beginPath();
  for (const [bx, by, r] of bumps) {
    ctx.moveTo(c.x + bx * k + r * k, c.y + by * k);
    ctx.arc(c.x + bx * k, c.y + by * k, r * k, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.fill();
  // light bulb
  ctx.fillStyle = '#ffe27a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 4 * k, 30 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(c.x - 14 * k, c.y + 24 * k, 28 * k, 18 * k);
  ctx.strokeRect(c.x - 14 * k, c.y + 24 * k, 28 * k, 18 * k);
  ctx.restore();
}
