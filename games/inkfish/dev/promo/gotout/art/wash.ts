import { makeCanvas, type Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { dab, path, smoothLoop, type Stops } from '../../seal/art/paint';

/** Brushwork shared by scenes 4, 5 and 7: a washed, hatched, inked shape; pen hatching; backdrops baked once. */

export const boilOf = (t: number): number => Math.floor(Math.max(0, t) * 8 + 1e-6) % 3;

/** A shape's bounding box. */
export function boxOf(shape: readonly Pt[]): { x0: number; y0: number; x1: number; y1: number } {
  return shape.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), y0: Math.min(b.y0, p.y), x1: Math.max(b.x1, p.x), y1: Math.max(b.y1, p.y) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
}

/** Mirrors the right half of an outline (from the top middle down to the bottom middle) into a closed, smoothed loop. */
export function mirrored(half: readonly Pt[], n = 6): Pt[] {
  const left = half.filter((p) => p.x > 0.01).map((p) => ({ x: -p.x, y: p.y })).reverse();
  return smoothLoop([...half, ...left], n);
}

/** Pen hatching clipped to `shape`: short strokes along `angle`, `gap` apart. */
export function hatch(ctx: CanvasRenderingContext2D, shape: readonly Pt[], angle: number, gap: number, alpha: number, seed = 1, colour = '#1b1a1f', from = 0, to = 1): void {
  const b = boxOf(shape);
  const c = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
  const r = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2;
  const rng = seeded(seed * 911 + 3);
  within(ctx, shape, () => {
    ctx.translate(c.x, c.y);
    ctx.rotate(angle);
    ctx.strokeStyle = colour;
    ctx.globalAlpha *= alpha;
    ctx.lineWidth = 1.3 * unitPx(ctx);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = -r + 2 * r * from; y < -r + 2 * r * to; y += gap * (0.8 + rng() * 0.4)) {
      let x = -r + rng() * r * 0.3;
      while (x < r) {
        const len = r * (0.14 + rng() * 0.3);
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + len / 2, y + gap * 0.25, x + len, y + (rng() - 0.5) * gap * 0.4);
        x += len + r * (0.03 + rng() * 0.16);
      }
    }
    ctx.stroke();
  });
}

/** A painted part: a top-to-bottom wash, whatever `inside` adds, then its ink outline. */
export function washed(ctx: CanvasRenderingContext2D, shape: readonly Pt[], stops: Stops, line: number, boil: number, inside?: () => void, colour?: string): void {
  const b = boxOf(shape);
  within(ctx, shape, () => {
    const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
    for (const [at, c] of stops) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(b.x0 - 1, b.y0 - 1, b.x1 - b.x0 + 2, b.y1 - b.y0 + 2);
    inside?.();
  });
  inkLine(ctx, shape, line, 0.88, boil, true, colour);
}

/** An ellipse as points. */
export const oval = (x: number, y: number, rx: number, ry: number, rot = 0, n = 26): Pt[] => {
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [ex, ey] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return { x: x + ex * c - ey * s, y: y + ex * s + ey * c };
  });
};

export function insideOf(shape: readonly Pt[], q: Pt): boolean {
  let hit = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = [shape[i]!, shape[j]!];
    if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

export interface Wart { readonly x: number; readonly y: number; readonly r: number }

/** Bumps scattered over a shape, not too close to each other or to `avoid` spots. */
export function scatterWarts(shape: readonly Pt[], n: number, r0: number, r1: number, seed: number, avoid: readonly Wart[] = []): Wart[] {
  const b = boxOf(shape);
  const rng = seeded(seed * 733 + 11);
  const out: Wart[] = [];
  for (let i = 0; i < n * 40 && out.length < n; i++) {
    const w = { x: b.x0 + rng() * (b.x1 - b.x0), y: b.y0 + rng() * (b.y1 - b.y0), r: r0 + (r1 - r0) * rng() ** 2 };
    if (!insideOf(shape, w)) continue;
    if ([...avoid, ...out].some((o) => Math.hypot(o.x - w.x, o.y - w.y) < (o.r + w.r) * 1.05)) continue;
    out.push(w);
  }
  return out;
}

/** One wart: a shadow under it, a rounded bump, its lit top and a thin ink crescent. */
export function paintWart(ctx: CanvasRenderingContext2D, w: Wart, base: string, lit: string, dark: string): void {
  fillShape(ctx, oval(w.x + w.r * 0.15, w.y + w.r * 0.35, w.r * 1.05, w.r * 0.9, 0, 12), dark, 0.4);
  const g = ctx.createRadialGradient(w.x - w.r * 0.3, w.y - w.r * 0.4, w.r * 0.1, w.x, w.y, w.r);
  g.addColorStop(0, lit);
  g.addColorStop(1, base);
  fillShape(ctx, oval(w.x, w.y, w.r, w.r * 0.86, 0, 14), g);
  if (w.r / unitPx(ctx) > 4) inkLine(ctx, oval(w.x, w.y, w.r, w.r * 0.86, 0, 14).slice(0, 7), 1.1, 0.5, 0);
}

const bakes = new Map<string, HTMLCanvasElement>();

/** A canvas painted once and kept (backdrops: the same picture every time, so scenes stay pure). */
export function baked(key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const have = bakes.get(key);
  if (have) return have;
  const { canvas, ctx } = makeCanvas(w, h);
  paint(ctx);
  bakes.set(key, canvas);
  return canvas;
}

/** A rounded polyline as a stroke in one colour with an ink edge (straps, ribbons, poles). */
export function rod(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, colour: string, ink = 1.6): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (width: number, c: string): void => {
    ctx.strokeStyle = c;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  };
  line(w + 2 * ink * unitPx(ctx), '#1b1a1f');
  line(w, colour);
  ctx.restore();
}

/** A soft flat shadow on the ground. */
export function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  dab(ctx, 0, 0, rx, '10,8,4', alpha);
  ctx.restore();
}

/** Something painted in the current frame of reference, however deep in an animal's own frame it is called from. */
export function pinned(ctx: CanvasRenderingContext2D, paint: () => void): () => void {
  const m = ctx.getTransform();
  return () => {
    ctx.save();
    ctx.setTransform(m);
    paint();
    ctx.restore();
  };
}

export { path };
