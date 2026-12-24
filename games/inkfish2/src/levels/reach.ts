import { bodyRadius, breaks, pushOn, sizeOf, swimSpeed } from '../logic/growth';
import type { Owned } from '../logic/evolve';
import { currentAt, makeField } from './field';
import type { LevelDef, Point } from './types';

const CELL = 0.125;

export interface Reach {
  /** Everywhere a fish of this size and these abilities can swim to from `from`. `girth` over 1 asks for elbow room. */
  flood(from: Point, step: number, own: Owned, girth?: number): (p: Point) => boolean;
}

/** Walks a level the way a fish would. Only used by tests: it proves that nothing is out of reach and no one gets trapped. */
export function makeReach(level: LevelDef): Reach {
  const { left, right, bottom } = level.world;
  const field = makeField(level);
  const top = Math.min(level.surface - 0.5, level.world.top);
  const W = Math.round((right - left) / CELL);
  const H = Math.round((top - bottom) / CELL);
  const room = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) room[j * W + i] = field.solid(left + i * CELL, bottom + j * CELL);
  const cell = ([x, y]: Point): number => Math.round((y - bottom) / CELL) * W + Math.round((x - left) / CELL);
  const at = (k: number): Point => [left + (k % W) * CELL, bottom + Math.floor(k / W) * CELL];

  const flood = (from: Point, step: number, own: Owned, girth = 1): ((p: Point) => boolean) => {
    const r = bodyRadius(sizeOf(step)) * girth;
    const shut = level.crystals.filter((c) => !breaks(c, step, own));
    const open = (k: number): boolean => {
      if (k < 0 || k >= room.length || room[k]! < r) return false;
      const [x, y] = at(k);
      return !shut.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + r);
    };
    const held = (k: number, dir: number): boolean => {
      const [x, y] = at(k);
      const c = currentAt(level.currents, x, y);
      return c !== undefined && Math.sign(c.push) === -dir && swimSpeed(own) < Math.abs(pushOn(c, step, own)) + 0.5;
    };
    const seen = new Uint8Array(W * H);
    // A fish may be a little too big for the exact spot it grew in, so begin from the nearest place that fits.
    const start = nearest(cell(from), open);
    const queue = start === undefined ? [] : [start];
    for (const k of queue) seen[k] = 1;
    while (queue.length) {
      const k = queue.pop()!;
      for (const [n, dir] of [[k - 1, -1], [k + 1, 1], [k - W, 0], [k + W, 0]] as const) {
        // Stepping off one side must not come back on the other.
        if (dir && Math.floor(n / W) !== Math.floor(k / W)) continue;
        if (seen[n] || !open(n) || (dir && held(k, dir))) continue;
        seen[n] = 1;
        queue.push(n);
      }
    }
    return (p) => nearest(cell(p), (k) => seen[k] === 1) !== undefined;
  };

  /** Searches a square of about 1.1 units each way. */
  const nearest = (k: number, ok: (k: number) => boolean): number | undefined => {
    for (let r = 0; r <= 9; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && ok(k + a * W + b)) return k + a * W + b;
    return undefined;
  };
  return { flood };
}
