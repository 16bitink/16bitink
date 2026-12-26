import { INK, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import type { Light, Ramp } from '../inky/colour';
import { drawTube, poly, type Rgb, rgb } from '../inky/paint';

/** The colours, the light and the small drawing helpers the short's pictures share. */

/** Olive green: Tyson was reported as a green mantis shrimp, not the rainbow peacock kind. */
export const OLIVE: Ramp = [[20, 28, 12], [50, 66, 24], [98, 116, 40], [148, 162, 62], [200, 206, 104], [240, 238, 170]];
/** His clubs: hard, pale amber. */
export const CLUB: Ramp = [[62, 24, 12], [136, 58, 22], [212, 112, 44], [244, 166, 84], [255, 214, 148], [255, 244, 214]];
/** Legs, belly and joints. */
export const CREAM: Ramp = [[42, 40, 20], [96, 94, 46], [164, 156, 86], [210, 200, 130], [240, 232, 176], [253, 248, 218]];
export const GOLD = '#ffcf52';
export const HALO = '#05091a';

export const LIGHT: Light = { key: [-0.35, -0.75, 0.66], ambient: 0.26, rim: [0.6, 0.6, 0.1], rimColour: [120, 214, 214], rimK: 0.9, wet: 0.45 };

export const penOf = (ctx: CanvasRenderingContext2D, seed: number, boil: number, wobble = 1): Pen => new Pen(ctx, seed + (boil % 3) * 977, wobble);
export const closed = (pts: readonly Pt[]): Pt[] => [...pts, pts[0]!];
export const pt = (x: number, y: number): Pt => ({ x, y });

/** A lit limb or feeler along a path, from radius r0 to r1. */
export function limb(ctx: CanvasRenderingContext2D, path: readonly Pt[], r0: number, r1: number, ramp: Ramp, seed: number, boil: number, line?: number, light: Light = LIGHT): void {
  // Rounded at both ends, like the joints of a leg.
  const len = path.reduce((s, p, i) => (i ? s + Math.hypot(p.x - path[i - 1]!.x, p.y - path[i - 1]!.y) : 0), 0) || 1;
  const cap = (d: number, r: number): number => (d >= r ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2)));
  drawTube(ctx, { path, radius: (s) => (r0 + (r1 - r0) * s) * cap(s * len, Math.min(r0, len * 0.4) * 0.8) * cap((1 - s) * len, Math.min(r1, len * 0.4) * 0.8), n: 34, seed, boil, detail: 0, ramp, ...(line === undefined ? {} : { line }) }, light);
}

/** A closed shape: fill, hatching on its shaded side, ink outline. */
export function shape(ctx: CanvasRenderingContext2D, pen: Pen, pts: readonly Pt[], fill: string | CanvasGradient, line: number, hatch?: { below: number; gap: number; angle?: number; alpha?: number }): void {
  poly(ctx, pts, fill);
  if (hatch) pen.hatch(pts, hatch.gap, hatch.angle ?? 0.5, Math.max(0.8, line * 0.35), { onlyBelow: hatch.below, alpha: hatch.alpha ?? 0.35 });
  pen.stroke(closed(pts), line, INK, 0.96, false);
}

/** A lit ball's gradient. */
export function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ramp: Ramp): CanvasGradient {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, r * 0.05, x, y, r * 1.08);
  const at: readonly (readonly [number, Rgb])[] = [[0, ramp[5]!], [0.22, ramp[4]!], [0.5, ramp[3]!], [0.76, ramp[2]!], [0.93, ramp[1]!], [1, ramp[0]!]];
  for (const [u, c] of at) g.addColorStop(u, rgb(c));
  return g;
}

/** Speckles over an area, fixed to it by their seed. */
export function speckle(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, n: number, r: number, color: string, alpha: number, seed: number): void {
  const rng = createRng(seed);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const q = Math.sqrt(rng());
    ctx.globalAlpha = alpha * (0.5 + 0.5 * rng());
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, r * (0.5 + rng()), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
