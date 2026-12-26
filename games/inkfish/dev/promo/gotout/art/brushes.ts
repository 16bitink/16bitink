import { INK, makeCanvas, type Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { softLine, taper } from '../../seal/art/paint';

/** Shared brushwork, easing and lettering for scenes 8 and 9 and their animals. */

export const BIG_FONT = '"Luckiest Guy"';
export const BOILS = 3;
export const boilAt = (t: number): number => Math.floor(Math.max(0, t) * 7) % BOILS;

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const mixN = (a: number, b: number, u: number): number => a + (b - a) * u;
/** Smoothstep from 0 at `a` to 1 at `b`. */
export const ramp = (t: number, a: number, b: number): number => {
  const u = clamp01((t - a) / (b - a || 1e-6));
  return u * u * (3 - 2 * u);
};
/** 0 before `at`, then a springy overshoot settling on 1. */
export const spring = (t: number, at: number, len = 0.5): number => {
  const u = (t - at) / len;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 1 - Math.exp(-5.5 * u) * Math.cos(9 * u) * (1 - u);
};
/** A single hump, 0 outside [at, at + len]. */
export const hump = (t: number, at: number, len: number): number => {
  const u = (t - at) / len;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
export const lerpAt = (a: Pt, b: Pt, u: number): Pt => ({ x: mixN(a.x, b.x, u), y: mixN(a.y, b.y, u) });

const baked = new Map<string, HTMLCanvasElement>();
/** A picture painted once and kept (the same pixels for the same key). */
export function bake(key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const have = baked.get(key);
  if (have) return have;
  const { canvas, ctx } = makeCanvas(w, h);
  paint(ctx);
  baked.set(key, canvas);
  return canvas;
}

/** Runs `paint` with the camera's `at` in the middle of the frame, `zoom` times bigger. */
export function camera(ctx: CanvasRenderingContext2D, at: Pt, zoom: number, paint: () => void, rot = 0): void {
  ctx.save();
  ctx.translate(960, 540);
  ctx.rotate(rot);
  ctx.scale(zoom, zoom);
  ctx.translate(-at.x, -at.y);
  paint();
  ctx.restore();
}

export function vertical(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: readonly (readonly [number, string])[]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

interface Down { readonly dark: string; readonly light: string; readonly n: number; readonly len: number; readonly w: number; readonly seed: number; readonly alpha?: number }

/** Fine feather strokes inside a shape, lying along `flow` (radians at a point). */
export function plumage(ctx: CanvasRenderingContext2D, shape: readonly Pt[], flow: (p: Pt) => number, d: Down): void {
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const rng = seeded(d.seed);
  within(ctx, shape, () => {
    for (let i = 0; i < d.n; i++) {
      const p = { x: x0 + rng() * (x1 - x0), y: y0 + rng() * (y1 - y0) };
      const a = flow(p) + (rng() - 0.5) * 0.35;
      const l = d.len * (0.6 + rng() * 0.8);
      const q = { x: p.x + Math.cos(a) * l, y: p.y + Math.sin(a) * l };
      const m = { x: (p.x + q.x) / 2 - Math.sin(a) * l * 0.12, y: (p.y + q.y) / 2 + Math.cos(a) * l * 0.12 };
      taper(ctx, [p, m, q], d.w, d.w * 0.2, i % 2 ? d.dark : d.light, (d.alpha ?? 0.3) * (0.5 + rng() * 0.5));
    }
  });
}

/** Rows of parallel ink hatching inside a shape. */
export function hatch(ctx: CanvasRenderingContext2D, shape: readonly Pt[], angle: number, gap: number, w: number, alpha: number, colour = INK, seed = 5): void {
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  const r = Math.hypot(Math.max(...xs) - c.x, Math.max(...ys) - c.y);
  const rng = seeded(seed);
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  within(ctx, shape, () => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w * unitPx(ctx);
    ctx.lineCap = 'round';
    for (let o = -r; o < r; o += gap * (0.75 + rng() * 0.5)) {
      ctx.globalAlpha = alpha * (0.5 + rng() * 0.5);
      const [a, b] = [-r * (0.4 + rng() * 0.6), r * (0.4 + rng() * 0.6)];
      ctx.beginPath();
      ctx.moveTo(c.x - dy * o + dx * a, c.y + dx * o + dy * a);
      ctx.lineTo(c.x - dy * o + dx * b, c.y + dx * o + dy * b);
      ctx.stroke();
    }
  });
}

/** Fill, then ink round it: the usual way a painted part is finished. */
export function part(ctx: CanvasRenderingContext2D, shape: readonly Pt[], fill: string | CanvasGradient, w: number, boil: number, alpha = 0.85): void {
  fillShape(ctx, shape, fill);
  inkLine(ctx, shape, w, alpha, boil, true);
}

/** Big cartoon lettering, light with a fat dark edge; `k` is its pop scale. */
export function bigText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill = '#ffffff', k = 1, rot = 0, alpha = 1): void {
  if (k <= 0.01 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(k, k);
  ctx.font = `400 ${size}px ${BIG_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = size * 0.2;
  ctx.strokeText(text, 0, size * 0.03);
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** A cartoon burst of short rays, `u` 0 .. 1 through its life. */
export function burst(ctx: CanvasRenderingContext2D, at: Pt, r: number, u: number, colour = '#fff6cf', n = 14): void {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2;
    const [r0, r1] = [r * (0.35 + 0.55 * u), r * (0.5 + 0.75 * Math.sqrt(u)) * (i % 2 ? 1 : 0.8)];
    taper(ctx, [{ x: at.x + Math.cos(a) * r0, y: at.y + Math.sin(a) * r0 }, { x: at.x + Math.cos(a) * r1, y: at.y + Math.sin(a) * r1 }], r * 0.09 * (1 - u), r * 0.02, colour, 1 - u);
  }
}

/** A leaf from `root` to `tip`: two-tone wash, veins, ink. */
export function leaf(ctx: CanvasRenderingContext2D, root: Pt, tip: Pt, w: number, dark: string, light: string, boil = 0, ink = 2): void {
  const [dx, dy] = [tip.x - root.x, tip.y - root.y];
  const len = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / len, dx / len];
  const bend = w * 0.22;
  const at = (u: number, v: number): Pt => ({ x: root.x + dx * u + nx * (v + bend * Math.sin(Math.PI * u)), y: root.y + dy * u + ny * (v + bend * Math.sin(Math.PI * u)) });
  const prof = (u: number): number => (w / 2) * Math.sin(Math.PI * u ** 0.8) ** 0.85;
  const us = Array.from({ length: 15 }, (_, i) => i / 14);
  const upper = us.map((u) => at(u, -prof(u)));
  const lower = us.map((u) => at(u, prof(u)));
  const mid = us.map((u) => at(u, 0));
  const shape = [...upper, ...[...lower].reverse()];
  const g = ctx.createLinearGradient(at(0.5, -w / 2).x, at(0.5, -w / 2).y, at(0.5, w / 2).x, at(0.5, w / 2).y);
  g.addColorStop(0, light);
  g.addColorStop(0.48, light);
  g.addColorStop(0.54, dark);
  g.addColorStop(1, dark);
  fillShape(ctx, shape, g);
  within(ctx, shape, () => {
    softLine(ctx, us.map((u) => at(u, -prof(u) * 0.55)), w * 0.16, '#f4ffd0', 0.3, 4);
    for (let i = 2; i < 13; i += 2) {
      for (const s of [-1, 1]) softLine(ctx, [at(i / 14, 0), at(Math.min(1, i / 14 + 0.13), s * prof(i / 14) * 0.95)], w * 0.018 + 1, s < 0 ? dark : '#dff0a8', 0.55, 1);
    }
  });
  inkLine(ctx, mid, ink * 0.7, 0.6, boil);
  inkLine(ctx, shape, ink, 0.85, boil, true);
}

/** A plain full-frame wash. */
export function fillFrame(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.fillRect(-40, -40, 2000, 1160);
}
