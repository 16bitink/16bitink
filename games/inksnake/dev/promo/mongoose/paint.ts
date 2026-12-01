import { closed, type Draw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { rgba } from '../../../src/art/wash';

/**
 * The paint both animals are made of: a union of shapes washed with one
 * gradient (so a body built of several pieces reads as one form), its
 * outline drawn by the stroke-then-fill trick (only the outer half of each
 * stroke survives, so the joins between the pieces vanish), glazes for the
 * light and the core shadow, and fur or scales laid inside it.
 */

export type Tones = readonly (readonly [string, number])[];

export interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

export function boxOf(shapes: readonly (readonly Pt[])[]): Box {
  const all = shapes.flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

export function unionPath(ctx: CanvasRenderingContext2D, shapes: readonly (readonly Pt[])[]): void {
  ctx.beginPath();
  for (const s of shapes) {
    s.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  }
}

/** Runs `draw` clipped to the union of `shapes`. */
export function inside(ctx: CanvasRenderingContext2D, shapes: readonly (readonly Pt[])[], draw: () => void): void {
  ctx.save();
  unionPath(ctx, shapes);
  ctx.clip();
  draw();
  ctx.restore();
}

/** A gradient from `stops` across the shapes' box, along `angle` (0 = top to bottom). */
export function wash(d: Draw, shapes: readonly (readonly Pt[])[], stops: readonly (readonly [number, string])[], angle = 0): void {
  const { ctx } = d.pen;
  const b = boxOf(shapes);
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const r = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2;
  const h = angle === 0 ? (b.y1 - b.y0) / 2 : r;
  const g = ctx.createLinearGradient(cx - Math.sin(angle) * h, cy - Math.cos(angle) * h, cx + Math.sin(angle) * h, cy + Math.cos(angle) * h);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.save();
  unionPath(ctx, shapes);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/** The outline of a union: every piece stroked twice as wide, before the fill covers the inner half. */
export function underline(d: Draw, shapes: readonly (readonly Pt[])[], w: number, colour: string): void {
  for (const s of shapes) d.pen.stroke(closed(s), w * 2, colour, 1, false);
}

/** A soft glaze (light or shade) clipped to the shapes. */
export function glazeIn(d: Draw, shapes: readonly (readonly Pt[])[], at: Pt, rx: number, ry: number, rot: number, colour: string, alpha: number): void {
  inside(d.pen.ctx, shapes, () => glaze(d.pen.ctx, at.x, at.y, rx, ry, rot, colour, alpha));
}

/**
 * Hairs inside the shapes, at stable places (from `seed`, so only the pen's
 * wobble boils), combed along `angle(x, y)`, `len` long, in weighted tones.
 */
export function fur(
  d: Draw, shapes: readonly (readonly Pt[])[], n: number, seed: number, len: number, angle: (x: number, y: number) => number, tones: Tones, width = 0.9, alpha = 0.6,
): void {
  const { pen } = d;
  const rng = createRng(seed);
  const b = boxOf(shapes);
  const total = tones.reduce((s, [, w]) => s + w, 0);
  inside(pen.ctx, shapes, () => {
    for (let i = 0; i < n; i++) {
      const x = b.x0 + rng() * (b.x1 - b.x0);
      const y = b.y0 + rng() * (b.y1 - b.y0);
      const a = angle(x, y) + (rng() - 0.5) * 0.35;
      const l = len * (0.6 + rng() * 0.7);
      let r = rng() * total;
      const tone = tones.find(([, w]) => (r -= w) < 0)?.[0] ?? tones[0]![0];
      const bend = (rng() - 0.5) * 0.3;
      const mid = pt(x + Math.cos(a + bend) * l * 0.5, y + Math.sin(a + bend) * l * 0.5);
      pen.hair([pt(x, y), mid, pt(x + Math.cos(a) * l, y + Math.sin(a) * l)], width, tone, alpha);
    }
  });
}

/** Tufts crossing a silhouette's edge (points along it), so the outline reads as fur, not a cut-out. */
export function fringe(d: Draw, edge: readonly Pt[], every: number, seed: number, len: number, angle: number, tones: Tones, width = 1.1): void {
  const rng = createRng(seed);
  const total = tones.reduce((s, [, w]) => s + w, 0);
  for (let i = 0; i < edge.length; i += every) {
    const p = edge[i]!;
    const a = angle + (rng() - 0.5) * 0.5;
    const l = len * (0.6 + rng() * 0.6);
    let r = rng() * total;
    const tone = tones.find(([, w]) => (r -= w) < 0)?.[0] ?? tones[0]![0];
    const from = pt(p.x - Math.cos(a) * l * 0.45, p.y - Math.sin(a) * l * 0.45);
    d.pen.hair([from, pt(p.x + Math.cos(a) * l * 0.1, p.y + Math.sin(a) * l * 0.1), pt(p.x + Math.cos(a) * l * 0.55, p.y + Math.sin(a) * l * 0.55)], width, tone, 0.85);
  }
}

/** A Catmull-Rom curve through `keys`, `per` samples per span. */
export function through(keys: readonly Pt[], per = 8): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < keys.length - 1; i++) {
    const p0 = keys[Math.max(0, i - 1)]!;
    const p1 = keys[i]!;
    const p2 = keys[i + 1]!;
    const p3 = keys[Math.min(keys.length - 1, i + 2)]!;
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, e: number): number =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3);
      out.push(pt(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y)));
    }
  }
  out.push(keys[keys.length - 1]!);
  return out;
}

/** Point `p` turned by `a` about the origin, then moved to `at`. */
export const place = (at: Pt, a: number, p: Pt): Pt => pt(at.x + p.x * Math.cos(a) - p.y * Math.sin(a), at.y + p.x * Math.sin(a) + p.y * Math.cos(a));

/** A soft shadow on the ground. */
export function groundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.35): void {
  glaze(ctx, x, y, rx, ry, 0, '#3a2a16', alpha);
}

export { rgba };
