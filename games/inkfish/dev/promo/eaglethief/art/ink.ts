import { INK, Pen, type Pt } from '../../../../src/art/pen';
import { unitPx } from '../../pelican/art/ink';

/**
 * The game's pen (../../../../src/art/pen.ts) set up for this short, so everything in it is drawn the way the
 * InkFish fish and birds are: a wobbly ink outline that thickens mid-stroke, flat watercolour washes laid
 * over paper (a little off register), parallel hatching for shade and fine hair lines for feathers and folds.
 * Every width here is in SCREEN px, whatever the current scale; a new seed per boil frame makes the lines boil.
 */

export { INK };
export const PAPER_FILL = '#fffaf0';

export interface Ink {
  readonly pen: Pen;
  /** Local units per screen px. */
  readonly px: number;
}

export function inkFor(ctx: CanvasRenderingContext2D, seed: number, wobble = 0.9): Ink {
  const px = unitPx(ctx);
  return { pen: new Pen(ctx, seed, wobble * px), px };
}

/** Paper, then a flat wash a hair off register (as the game's fish are washed). */
export function wash(k: Ink, shape: readonly Pt[], color: string, alpha: number, paper = true): void {
  if (paper) k.pen.fill(shape, PAPER_FILL, 1);
  const { ctx } = k.pen;
  k.pen.clipped(shape, () => {
    ctx.translate(1.2 * k.px, 0.8 * k.px);
    k.pen.fill(shape, color, alpha);
    ctx.translate(-1.2 * k.px, -0.8 * k.px);
  });
}

/** A closed ink outline, `w` screen px. */
export function outline(k: Ink, shape: readonly Pt[], w: number, color = INK, alpha = 1): void {
  k.pen.stroke([...shape, shape[0]!], w * k.px, color, alpha, false);
}

/** An open ink line (retraced faintly, like a contour). */
export function line(k: Ink, pts: readonly Pt[], w: number, color = INK, alpha = 1): void {
  k.pen.stroke(pts, w * k.px, color, alpha, true);
}

/** A fine single pass for detail. */
export function hair(k: Ink, pts: readonly Pt[], w = 1.1, color = INK, alpha = 0.8): void {
  k.pen.hair(pts, w * k.px, color, alpha);
}

/** Parallel hatching clipped to `shape`, `spacing` screen px apart. */
export function hatch(k: Ink, shape: readonly Pt[], spacing: number, angle: number, w = 1, alpha = 0.55, color = INK): void {
  k.pen.hatch(shape, spacing * k.px, angle, w * k.px, { alpha, color });
}

/** Hatching only inside `shape` where it overlaps `area` (shade one side of a form). */
export function shadeIn(k: Ink, shape: readonly Pt[], area: readonly Pt[], spacing: number, angle: number, w = 1, alpha = 0.55, color = INK): void {
  k.pen.clipped(shape, () => hatch(k, area, spacing, angle, w, alpha, color));
}

/** A tube (a toe, a leg, a quill's shaft): an ink edge round a coloured core, `w` screen px wide. */
export function tube(k: Ink, pts: readonly Pt[], w: number, color: string, edge = 2.2): void {
  const { ctx } = k.pen;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [c, width] of [[INK, w + edge * 2], [color, w]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = width * k.px;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.restore();
}

/** A row of little feather scallops from a to b, bulging to the left of a→b by `bulge` units. */
export function scallops(k: Ink, a: Pt, b: Pt, count: number, bulge: number, w = 1, alpha = 0.6, color = INK): void {
  const nx = -(b.y - a.y);
  const ny = b.x - a.x;
  const len = Math.hypot(nx, ny) || 1;
  for (let i = 0; i < count; i++) {
    const p0 = lerpPt(a, b, i / count);
    const p1 = lerpPt(a, b, (i + 1) / count);
    const mid = lerpPt(p0, p1, 0.5);
    const c = { x: mid.x + (nx / len) * bulge, y: mid.y + (ny / len) * bulge };
    hair(k, quad(p0, c, p1, 5), w, color, alpha);
  }
}

export const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export function quad(a: Pt, c: Pt, b: Pt, n = 10): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
}

/** A seeded 0..1 random stream (stable between frames, unlike the pen's boil). */
export function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
