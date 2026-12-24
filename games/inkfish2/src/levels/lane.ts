import type { Point } from './types';

const CELL = 0.5;
/** Water wider than this on every side is as good as any. */
const ROOMY = 2.6;
/** How much a narrow place counts against a way. */
const TIGHT = 6;

/** The roomiest way through the rock for something big, as points half a unit apart. Empty when there is none. */
export function laneThrough(solid: (x: number, y: number) => number, box: { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }, from: Point, to: Point, r: number): Point[] {
  const W = Math.floor((box.right - box.left) / CELL) + 1;
  const H = Math.floor((box.top - box.bottom) / CELL) + 1;
  const at = (k: number): Point => [box.left + (k % W) * CELL, box.bottom + Math.floor(k / W) * CELL];
  const cell = ([x, y]: Point): number => Math.round((y - box.bottom) / CELL) * W + Math.round((x - box.left) / CELL);
  const cost = Int32Array.from({ length: W * H }, (_, k) => {
    const room = solid(...at(k));
    return room < r ? 0 : 1 + Math.round(Math.max(0, ROOMY - room) * TIGHT);
  });
  const best = new Int32Array(W * H).fill(-1);
  const back = new Int32Array(W * H).fill(-1);
  const goal = cell(to);
  // Cells wait in rows by how far they are, so the nearest is always next.
  const rows: number[][] = [[cell(from)]];
  best[cell(from)] = 0;
  for (let d = 0; d < rows.length && best[goal]! < 0; d++) {
    for (const k of rows[d] ?? []) {
      if (best[k] !== d) continue;
      const x = k % W;
      for (const m of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) {
        if (m < 0 || m >= cost.length || !cost[m]) continue;
        const far = d + cost[m]!;
        if (best[m]! >= 0 && best[m]! <= far) continue;
        best[m] = far;
        back[m] = k;
        (rows[far] ??= []).push(m);
      }
    }
  }
  if (best[goal]! < 0) return [];
  const way: Point[] = [];
  for (let k = goal; k >= 0; k = back[k]!) way.unshift(at(k));
  return way;
}

/** Follows a lane towards something that moves. */
export interface Follower { /** Where to swim next from `q` to get to `p`. */ next(q: { x: number; y: number }, p: { x: number; y: number }): Point }
const AHEAD = 5;
export function follow(lane: readonly Point[]): Follower {
  const nearest = (p: { x: number; y: number }): number => lane.reduce((b, [x, y], i) => (Math.hypot(x - p.x, y - p.y) < Math.hypot(lane[b]![0] - p.x, lane[b]![1] - p.y) ? i : b), 0);
  return {
    next(q, p) {
      const [here, there] = [nearest(q), nearest(p)];
      return lane[here + Math.max(-AHEAD, Math.min(AHEAD, there - here))]!;
    },
  };
}
