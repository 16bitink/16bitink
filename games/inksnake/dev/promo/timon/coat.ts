import type { Draw } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { boxOf, inside } from './paint';

/**
 * The mongoose's grizzled coat, laid over its washes: soft blotches of
 * warmer and cooler grey-brown (so no area is one flat colour), then the
 * ticking — thousands of short hairs, each banded dark and pale, combed one
 * way — that makes the coat read salt-and-pepper from a distance, then a
 * few longer pale guard hairs catching the light.
 */

export type Comb = (x: number, y: number) => number;

/** Soft blotches of `tones` at stable places inside the shapes. */
export function mottle(d: Draw, shapes: readonly (readonly Pt[])[], n: number, seed: number, size: number, tones: readonly string[], alpha: number): void {
  const rng = createRng(seed);
  const b = boxOf(shapes);
  inside(d.pen.ctx, shapes, () => {
    for (let i = 0; i < n; i++) {
      const x = b.x0 + rng() * (b.x1 - b.x0);
      const y = b.y0 + rng() * (b.y1 - b.y0);
      glaze(d.pen.ctx, x, y, size * (0.6 + rng() * 0.8), size * (0.4 + rng() * 0.5), rng() * Math.PI, tones[Math.floor(rng() * tones.length)]!, alpha * (0.6 + rng() * 0.6));
    }
  });
}

export interface Ticking {
  readonly n: number;
  readonly len: number;
  readonly width: number;
  /** The pale tips' share, 0 .. 1. */
  readonly pale: number;
  readonly paleInk: string;
  readonly darkInk: string;
  readonly alpha: number;
}

/** Short ticked hairs combed along `comb`, batched into two paths (one dark, one pale) so thousands stay cheap. */
export function tick(d: Draw, shapes: readonly (readonly Pt[])[], seed: number, comb: Comb, t: Ticking): void {
  const { ctx } = d.pen;
  const rng = createRng(seed);
  const b = boxOf(shapes);
  const dark = new Path2D();
  const pale = new Path2D();
  for (let i = 0; i < t.n; i++) {
    const x = b.x0 + rng() * (b.x1 - b.x0);
    const y = b.y0 + rng() * (b.y1 - b.y0);
    const a = comb(x, y) + (rng() - 0.5) * 0.4;
    const l = t.len * (0.55 + rng() * 0.8);
    const bend = (rng() - 0.5) * l * 0.3;
    const path = rng() < t.pale ? pale : dark;
    path.moveTo(x, y);
    path.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * bend, y + Math.sin(a) * l * 0.5 + Math.cos(a) * bend, x + Math.cos(a) * l, y + Math.sin(a) * l);
  }
  inside(ctx, shapes, () => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = t.width;
    ctx.globalAlpha = t.alpha;
    ctx.strokeStyle = t.darkInk;
    ctx.stroke(dark);
    ctx.strokeStyle = t.paleInk;
    ctx.stroke(pale);
    ctx.restore();
  });
}

/** The coat's standard ticking at `scale` (1 on the body, smaller on the face, longer on the tail). */
export function grizzle(d: Draw, shapes: readonly (readonly Pt[])[], seed: number, comb: Comb, density: number, scale = 1): void {
  tick(d, shapes, seed, comb, { n: Math.round(density * 0.45), len: 5.5 * scale, width: 1.1 * scale, pale: 0, paleInk: '#000', darkInk: '#2e261d', alpha: 0.26 });
  tick(d, shapes, seed + 1, comb, { n: Math.round(density * 0.3), len: 4.5 * scale, width: 0.9 * scale, pale: 1, paleInk: '#d9cbb0', darkInk: '#000', alpha: 0.3 });
  tick(d, shapes, seed + 2, comb, { n: Math.round(density * 0.4), len: 2.4 * scale, width: 1.1 * scale, pale: 0.55, paleInk: '#f1e8d4', darkInk: '#1f1913', alpha: 0.42 });
  tick(d, shapes, seed + 3, comb, { n: Math.round(density * 0.03), len: 9 * scale, width: 0.6 * scale, pale: 0.5, paleInk: '#f3ecdc', darkInk: '#1d1813', alpha: 0.25 });
}

/** Soft tufts just over a silhouette's edge (points along it), combed back, so the outline reads as fur, not a cut edge. */
export function tufts(d: Draw, edge: readonly Pt[], every: number, seed: number, len: number, angle: number | ((p: Pt) => number), inks: readonly string[], width = 1.4): void {
  const rng = createRng(seed);
  const { ctx } = d.pen;
  const paths = inks.map(() => new Path2D());
  for (let i = 0; i < edge.length; i += every) {
    const p = edge[i]!;
    for (let j = 0; j < 3; j++) {
      const a = (typeof angle === 'number' ? angle : angle(p)) + (rng() - 0.5) * 0.6;
      const l = len * (0.5 + rng() * 0.7);
      const from = { x: p.x - Math.cos(a) * l * 0.6 + (rng() - 0.5) * 3, y: p.y - Math.sin(a) * l * 0.6 + (rng() - 0.5) * 3 };
      const path = paths[Math.floor(rng() * paths.length)]!;
      path.moveTo(from.x, from.y);
      path.quadraticCurveTo(from.x + Math.cos(a) * l * 0.5, from.y + Math.sin(a) * l * 0.5 - l * 0.08, from.x + Math.cos(a) * l, from.y + Math.sin(a) * l);
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  paths.forEach((path, i) => {
    ctx.strokeStyle = inks[i]!;
    ctx.stroke(path);
  });
  ctx.restore();
}
