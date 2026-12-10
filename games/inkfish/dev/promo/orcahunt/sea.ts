import { smooth } from '../short';

/**
 * The water every picture sits in: bright saturated blue by default, tinted
 * per place (a green fjord, the Salish Sea, South African green, the
 * turquoise Gulf of California, the deep blue of Bremer Canyon), with soft
 * light shafts and drifting specks, plus the sand band and the surface.
 */

const W = 1920;
const H = 1080;

export type Tint = 'blue' | 'fjord' | 'pacific' | 'kelp' | 'shore' | 'cape' | 'turquoise' | 'deep' | 'night' | 'ice';

export const TINTS: Readonly<Record<Tint, readonly [string, string]>> = {
  blue: ['#2b9be8', '#0a4fa8'],
  fjord: ['#3f9c9a', '#0e4a5e'],
  pacific: ['#2a92c9', '#0b4b7c'],
  kelp: ['#4a96a6', '#14485a'],
  shore: ['#4a95bd', '#164a6e'],
  cape: ['#3aa39a', '#0d5a5e'],
  turquoise: ['#2fc0d6', '#0a6c99'],
  deep: ['#1d6fc2', '#06244f'],
  night: ['#123a6e', '#030d22'],
  ice: ['#6fc3ea', '#0d4f8a'],
};

const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: string, b: string, u: number): string => {
  const [x, y] = [hex(a), hex(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i]! - v) * u)).join(',')})`;
};

/** Two tints blended: u 0 = a, 1 = b. */
export const blendTint = (a: Tint, b: Tint, u: number): readonly [string, string] => {
  const k = smooth(Math.max(0, Math.min(1, u)));
  return [mix(TINTS[a][0], TINTS[b][0], k), mix(TINTS[a][1], TINTS[b][1], k)];
};

/** Fills the frame with water: `drift` slides the light shafts and specks sideways (px). */
export function drawWater(ctx: CanvasRenderingContext2D, colours: readonly [string, string], t: number, drift = 0, top = 0): void {
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, colours[0]);
  g.addColorStop(1, colours[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, H - top);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 7; k++) {
    const x = ((k * 337 + drift * 0.3 + 60 * Math.sin(t * 0.21 + k)) % (W + 400) + W + 400) % (W + 400) - 200;
    const sh = ctx.createLinearGradient(0, top, 0, top + 820);
    sh.addColorStop(0, 'rgba(255,255,255,0.10)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + 70 + 20 * (k % 3), top);
    ctx.lineTo(x - 110 + 40 * (k % 2), top + 820);
    ctx.lineTo(x - 260, top + 820);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(235,248,255,0.35)';
  for (let k = 0; k < 70; k++) {
    const sx = (((k * 271.3 + drift * (0.4 + (k % 5) * 0.12) + t * 9) % W) + W) % W;
    const sy = top + (((k * 157.7 - t * (5 + (k % 4) * 3)) % (H - top)) + (H - top)) % (H - top);
    ctx.beginPath();
    ctx.arc(sx, sy, 1 + (k % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The sand band from `y` down: the counter's panel. */
export function drawSand(ctx: CanvasRenderingContext2D, y: number, phase: number, colours: readonly [string, string, string] = ['#d9c08a', '#b49b6c', '#6a5a43']): void {
  const g = ctx.createLinearGradient(0, y - 10, 0, H);
  g.addColorStop(0, colours[0]);
  g.addColorStop(0.3, colours[1]);
  g.addColorStop(1, colours[2]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + 4 * Math.sin((x + phase) * 0.012));
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The sky above a surface line at `y` and the wavy line itself. */
export function drawSurface(ctx: CanvasRenderingContext2D, y: number, t: number, sky: readonly [string, string] = ['#9fd6f5', '#e6f5fb'], chop = 8): void {
  const g = ctx.createLinearGradient(0, 0, 0, y);
  g.addColorStop(0, sky[0]);
  g.addColorStop(1, sky[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  for (let x = W; x >= 0; x -= 30) ctx.lineTo(x, y + chop * Math.sin(x * 0.011 + t * 1.8) + chop * 0.4 * Math.sin(x * 0.031 - t * 2.4));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 30) {
    const yy = y + chop * Math.sin(x * 0.011 + t * 1.8) + chop * 0.4 * Math.sin(x * 0.031 - t * 2.4);
    if (x === 0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
}

/** A dark-blue drain over the frame (0..1). */
export function drain(ctx: CanvasRenderingContext2D, u: number, colour = '2,12,32'): void {
  if (u <= 0) return;
  ctx.fillStyle = `rgba(${colour},${Math.min(1, u) * 0.75})`;
  ctx.fillRect(0, 0, W, H);
}
