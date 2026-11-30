import type { WeedDef } from '../level/types';
import type { WeedView } from './types';

/**
 * Weeds: algae strands, polylines with a thickness r (world units). Solid
 * for every cell and bead: things slide along them. Pure geometry here so
 * the sim, the bots and the tests share it.
 */

interface Pt { readonly x: number; readonly y: number }

/** Weeds of a level with ids (static: the same array every view). */
export function buildWeeds(defs: readonly WeedDef[] | undefined, firstId: number): readonly WeedView[] {
  return (defs ?? []).map((d, i) => ({ id: firstId + i, points: d.points.map((p) => ({ x: p.x, y: p.y })), r: d.r, ...(d.kind === 'crust' ? { kind: 'crust' as const } : {}) }));
}

/** Closest point on segment ab to p. */
function closest(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return { x: a.x + dx * t, y: a.y + dy * t };
}

/** Distance from p to the weed's centre line. */
export function weedDistance(weed: WeedView, p: Pt): number {
  let m = Infinity;
  const pts = weed.points;
  for (let i = 0; i + 1 < pts.length; i++) {
    const q = closest(p, pts[i]!, pts[i + 1]!);
    m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y));
  }
  return m;
}

/** Smallest gap between p and any weed's surface (negative = inside one). */
export function weedClearance(weeds: readonly WeedView[], p: Pt): number {
  let m = Infinity;
  for (const wd of weeds) m = Math.min(m, weedDistance(wd, p) - wd.r);
  return m;
}

/** Push a body of radius r out of every weed and drop its velocity into the weed (it slides along). */
export function collideWeeds(
  weeds: readonly WeedView[],
  t: { x: number; y: number; ex: number; ey: number; vx?: number; vy?: number },
  r: number,
): void {
  for (const wd of weeds) {
    const pts = wd.points;
    const lim = wd.r + r;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      if (t.x < Math.min(a.x, b.x) - lim || t.x > Math.max(a.x, b.x) + lim || t.y < Math.min(a.y, b.y) - lim || t.y > Math.max(a.y, b.y) + lim) continue;
      const q = closest(t, a, b);
      const dx = t.x - q.x;
      const dy = t.y - q.y;
      const d = Math.hypot(dx, dy);
      if (d >= lim) continue;
      // exactly on the line: push out sideways from the segment
      const sl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = d > 1e-6 ? dx / d : -(b.y - a.y) / sl;
      const ny = d > 1e-6 ? dy / d : (b.x - a.x) / sl;
      t.x = q.x + nx * lim;
      t.y = q.y + ny * lim;
      const en = t.ex * nx + t.ey * ny;
      if (en < 0) {
        t.ex -= nx * en;
        t.ey -= ny * en;
      }
      if (t.vx !== undefined && t.vy !== undefined) {
        const vn = t.vx * nx + t.vy * ny;
        if (vn < 0) {
          t.vx -= nx * vn;
          t.vy -= ny * vn;
        }
      }
    }
  }
}

const cross = (o: Pt, a: Pt, b: Pt): number => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Distance between segments ab and cd (0 when they cross). */
function segDistance(a: Pt, b: Pt, c: Pt, d: Pt): number {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
  const pd = (p: Pt, s: Pt, e: Pt): number => {
    const q = closest(p, s, e);
    return Math.hypot(p.x - q.x, p.y - q.y);
  };
  return Math.min(pd(a, c, d), pd(b, c, d), pd(c, a, b), pd(d, a, b));
}

/** Does the straight swim from `from` to `to` (body radius pad) hit this weed? */
export function weedBlocks(weed: WeedView, from: Pt, to: Pt, pad: number): boolean {
  const pts = weed.points;
  for (let i = 0; i + 1 < pts.length; i++) if (segDistance(from, to, pts[i]!, pts[i + 1]!) < weed.r + pad) return true;
  return false;
}

/** The blocking weed nearest to `from`, if any. */
export function firstBlocking(weeds: readonly WeedView[], from: Pt, to: Pt, pad: number): WeedView | null {
  let best: WeedView | null = null;
  let bestD = Infinity;
  for (const wd of weeds) {
    if (!weedBlocks(wd, from, to, pad)) continue;
    const d = weedDistance(wd, from);
    if (d < bestD) {
      bestD = d;
      best = wd;
    }
  }
  return best;
}

/** A point just past one end of the weed (end 0 = first point, 1 = last), `pad` clear of it. */
export function weedEnd(weed: WeedView, end: 0 | 1, pad: number): Pt {
  const pts = weed.points;
  const e = end === 0 ? pts[0]! : pts[pts.length - 1]!;
  const n = end === 0 ? pts[1]! : pts[pts.length - 2]!;
  const l = Math.hypot(e.x - n.x, e.y - n.y) || 1;
  const k = (weed.r + pad) / l;
  return { x: e.x + (e.x - n.x) * k, y: e.y + (e.y - n.y) * k };
}
