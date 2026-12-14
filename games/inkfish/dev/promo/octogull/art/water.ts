import { VIDEO } from '../../short';

/**
 * The split-level set at Ogden Point: the harbour painting above the
 * waterline (the breakwater and its lighthouse, seen from the water), the
 * sea below, light shafts, drifting specks and bubbles, the bright line of
 * the surface, splashes and rings. Everything is in screen px; `water` is the
 * surface's screen y.
 */

const LOOP = 19.5;
const cyc = (t: number, perLoop: number, phase = 0): number => Math.sin((2 * Math.PI * perLoop * t) / LOOP + phase);
const frac = (v: number): number => v - Math.floor(v);

/** harbour.png's row drawn at the waterline, and its scale on the set. */
const HARBOUR_ROW = 445;
const HARBOUR_K = 1.32;

export interface SetLook {
  /** 0 .. 1: the creepy dark over the sea. */
  readonly dark: number;
}

/** Above the waterline: the harbour from sea level, a little hazed so the animals stand out. */
export function drawAbove(ctx: CanvasRenderingContext2D, harbour: HTMLImageElement, water: number, zoom: number): void {
  const k = HARBOUR_K * zoom;
  const w = harbour.width * k;
  const top = water - HARBOUR_ROW * k;
  const x = (VIDEO.width - w) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIDEO.width, water);
  ctx.clip();
  // Sky above the painting's own sky, in its colours.
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, top + 40));
  sky.addColorStop(0, '#8fb7de');
  sky.addColorStop(1, '#b6d0ea');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIDEO.width, water);
  ctx.drawImage(harbour, x, top, w, harbour.height * k);
  // The painting's top edge melts into the sky.
  const melt = ctx.createLinearGradient(0, top, 0, top + 60 * zoom);
  melt.addColorStop(0, 'rgba(182,208,234,1)');
  melt.addColorStop(1, 'rgba(182,208,234,0)');
  ctx.fillStyle = melt;
  ctx.fillRect(0, top - 2, VIDEO.width, 62 * zoom + 2);
  ctx.fillStyle = 'rgba(235,242,248,0.22)';
  ctx.fillRect(0, 0, VIDEO.width, water);
  ctx.restore();
}

/** Below the waterline: green-blue sea darkening with depth, shafts of light, specks. */
export function drawBelow(ctx: CanvasRenderingContext2D, water: number, t: number, look: SetLook): void {
  const H = VIDEO.height;
  const W = VIDEO.width;
  if (water >= H) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, Math.max(0, water), W, H);
  ctx.clip();
  const g = ctx.createLinearGradient(0, water, 0, water + 1100);
  g.addColorStop(0, mix('#3f8f8c', '#17343c', look.dark));
  g.addColorStop(0.45, mix('#1f5c66', '#0b1e26', look.dark));
  g.addColorStop(1, mix('#0d2f3d', '#03090d', look.dark));
  ctx.fillStyle = g;
  ctx.fillRect(0, water, W, H - water);
  // Shafts of light from the surface, swaying.
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 210 + 40 * cyc(t, 3 + i, i);
    const a = (0.05 - 0.035 * look.dark) * (0.7 + 0.3 * cyc(t, 5 + i, i * 2));
    const shaft = ctx.createLinearGradient(0, water, 0, water + 900);
    shaft.addColorStop(0, `rgba(210,240,230,${a})`);
    shaft.addColorStop(1, 'rgba(210,240,230,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x - 30, water);
    ctx.lineTo(x + 40, water);
    ctx.lineTo(x + 170, water + 900);
    ctx.lineTo(x + 40, water + 900);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // Specks drifting up.
  ctx.fillStyle = `rgba(220,240,230,${0.35 - 0.2 * look.dark})`;
  for (let i = 0; i < 40; i++) {
    const x = frac(i * 0.618) * W + 12 * cyc(t, 2 + (i % 4), i);
    const y = water + 30 + frac(i * 0.377 - (t * (2 + (i % 3))) / LOOP) * (H - water);
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function mix(a: string, b: string, u: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i]! - v) * Math.max(0, Math.min(1, u))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

let SCRATCH: HTMLCanvasElement | null = null;

/**
 * Draws `paint` (in screen px) through the surface: what is under the
 * waterline takes the sea's colour, and goes darker with `dark`.
 */
export function drawThroughSurface(ctx: CanvasRenderingContext2D, water: number, dark: number, paint: (c: CanvasRenderingContext2D) => void): void {
  SCRATCH ??= document.createElement('canvas');
  SCRATCH.width = VIDEO.width;
  SCRATCH.height = VIDEO.height;
  const s = SCRATCH.getContext('2d')!;
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, VIDEO.width, VIDEO.height);
  paint(s);
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'source-atop';
  const tint = s.createLinearGradient(0, water, 0, water + 700);
  tint.addColorStop(0, `rgba(40,120,125,${0.14 + 0.3 * dark})`);
  tint.addColorStop(1, `rgba(10,45,60,${0.42 + 0.3 * dark})`);
  s.fillStyle = tint;
  s.fillRect(0, water, VIDEO.width, VIDEO.height - water);
  s.globalCompositeOperation = 'source-over';
  ctx.drawImage(SCRATCH, 0, 0);
}

/** The bright line of the surface, rippling, with the underside's silver sheen just below. */
export function drawSurface(ctx: CanvasRenderingContext2D, water: number, t: number): void {
  const W = VIDEO.width;
  ctx.save();
  const sheen = ctx.createLinearGradient(0, water, 0, water + 46);
  sheen.addColorStop(0, 'rgba(200,235,230,0.55)');
  sheen.addColorStop(1, 'rgba(200,235,230,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, water, W, 46);
  ctx.strokeStyle = 'rgba(245,252,250,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 12) {
    const y = water + 3 * Math.sin(x / 47 + (2 * Math.PI * 9 * t) / LOOP) + 2 * Math.sin(x / 19 - (2 * Math.PI * 14 * t) / LOOP);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** White water churned where the fight breaks the surface, from x0 to x1. */
export function drawFoam(ctx: CanvasRenderingContext2D, water: number, x0: number, x1: number, t: number, amount: number): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(250,253,252,${0.75 * amount})`;
  const n = 22;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const x = x0 + (x1 - x0) * u + 10 * cyc(t, 31, i);
    const r = (14 + 12 * Math.abs(cyc(t, 23, i * 1.7))) * amount * (0.6 + 0.4 * Math.sin(Math.PI * u));
    ctx.beginPath();
    ctx.ellipse(x, water + 2, r * 1.6, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Drops thrown up by the flapping, repeating `perLoop` times a loop: each
 * flies an arc from the surface between x0 and x1 and falls back.
 */
export function drawDrops(ctx: CanvasRenderingContext2D, water: number, x0: number, x1: number, t: number, amount: number, perLoop = 25): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.fillStyle = 'rgba(240,250,250,0.85)';
  ctx.strokeStyle = 'rgba(40,90,100,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) {
    const phase = frac((t * perLoop) / LOOP + i * 0.137);
    const sx = x0 + (x1 - x0) * frac(i * 0.618);
    const vx = (frac(i * 0.29) - 0.5) * 260;
    const vy = 300 + 260 * frac(i * 0.83);
    const s = phase * 0.9;
    const x = sx + vx * s;
    const y = water - (vy * s - 0.5 * 1500 * s * s);
    if (y > water) continue;
    const r = (4 + 5 * frac(i * 0.41)) * amount;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.8, r * 1.15, Math.atan2(vy - 1500 * s, vx) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** The crown of the splash as it goes under, 0 .. 1. */
export function drawSplash(ctx: CanvasRenderingContext2D, water: number, cx: number, u: number): void {
  if (u <= 0 || u >= 1) return;
  const fade = 1 - u;
  ctx.save();
  ctx.fillStyle = `rgba(248,252,252,${0.9 * fade})`;
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.08 + 0.84 * (i / 25));
    const v = 700 + 500 * frac(i * 0.61);
    const s = u * 0.9;
    const x = cx - Math.cos(a) * v * s * 0.8;
    const y = water - (Math.sin(a) * v * s - 0.5 * 2200 * s * s);
    if (y > water + 10) continue;
    const r = 8 + 12 * frac(i * 0.37);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The white dome at the surface.
  const dome = Math.sin(Math.PI * Math.min(1, u * 1.6));
  ctx.beginPath();
  ctx.ellipse(cx, water, 300 * dome + 40, 90 * dome, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

/** Rings spreading on the surface and bubbles coming up from below, after it has gone. */
export function drawRings(ctx: CanvasRenderingContext2D, water: number, cx: number, s: number, t: number): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const r = 80 + 260 * (s * 0.8 + i * 0.3);
    const a = Math.max(0, 0.95 - r / 800);
    ctx.strokeStyle = `rgba(250,253,252,${a})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx, water, r, r * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawBubbles(ctx, water, cx, t, 1, 26);
  ctx.restore();
}

/** Bubbles rising to the surface around x = cx. */
export function drawBubbles(ctx: CanvasRenderingContext2D, water: number, cx: number, t: number, amount: number, perLoop = 20): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(225,248,245,${0.8 * amount})`;
  ctx.fillStyle = `rgba(225,248,245,${0.18 * amount})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const p = frac((t * perLoop) / LOOP / 3 + i * 0.173);
    const x = cx + (frac(i * 0.618) - 0.5) * 300 + 14 * Math.sin(p * 9 + i);
    const y = water + 40 + (1 - p) * 760;
    const r = 5 + 11 * frac(i * 0.43);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
