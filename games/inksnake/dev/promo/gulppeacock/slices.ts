import type { Pt } from '../sprites';

/** A drawing bent along a curve: one column of it, texture place `u` (units), from its top edge to its bottom one on screen. */
export interface Column {
  readonly u: number;
  readonly top: Pt;
  readonly bottom: Pt;
}
export interface Texture {
  readonly canvas: HTMLCanvasElement;
  /** Canvas px per unit; the band of it that is laid (units). */
  readonly res: number;
  readonly v0: number;
  readonly v1: number;
  /** The texture repeats every `period` units along u. */
  readonly period?: number;
}

const mid = (c: Column): Pt => ({ x: (c.top.x + c.bottom.x) / 2, y: (c.top.y + c.bottom.y) / 2 });

/** Lays `tex` through the columns in thin slices; `each` may paint over a slice, in its own space (u from 0, v from v0). */
export function drawColumns(ctx: CanvasRenderingContext2D, tex: Texture, cols: readonly Column[], overlapPx = 0.9, each?: (i: number, du: number) => void): void {
  const height = tex.v1 - tex.v0;
  ctx.save();
  const base = ctx.getTransform();
  for (let i = 0; i + 1 < cols.length; i++) {
    const [a, b] = [cols[i]!, cols[i + 1]!];
    const du = Math.abs(b.u - a.u);
    const back = b.u < a.u;
    const [ma, mb] = [mid(a), mid(b)];
    const len = Math.hypot(mb.x - ma.x, mb.y - ma.y);
    if (du < 1e-6 || len < 1e-6) continue;
    const top = { x: (a.top.x + b.top.x - (mb.x - ma.x)) / 2, y: (a.top.y + b.top.y - (mb.y - ma.y)) / 2 };
    const bottom = { x: (a.bottom.x + b.bottom.x - (mb.x - ma.x)) / 2, y: (a.bottom.y + b.bottom.y - (mb.y - ma.y)) / 2 };
    const k = back ? -1 : 1;
    const [ex, ey] = [((mb.x - ma.x) / du) * k, ((mb.y - ma.y) / du) * k];
    const start = back ? { x: top.x + (mb.x - ma.x), y: top.y + (mb.y - ma.y) } : top;
    const from = Math.min(a.u, b.u);
    const u0 = tex.period ? ((from % tex.period) + tex.period) % tex.period : from;
    const over = (overlapPx / len) * du;
    ctx.setTransform(base);
    ctx.transform(ex, ey, (bottom.x - top.x) / height, (bottom.y - top.y) / height, start.x, start.y);
    ctx.drawImage(tex.canvas, u0 * tex.res, tex.v0 * tex.res, (du + over) * tex.res, height * tex.res, 0, 0, du + over, height);
    each?.(i, du + over);
  }
  ctx.restore();
}
