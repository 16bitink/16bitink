import { bodyRadius, breaks, pushOn, sizeOf, swimSpeed } from '../logic/growth';
import type { Owned } from '../logic/evolve';
import { chunksOf, lidOver, SOLID } from '../logic/ice';
import { currentAt, makeField } from './field';
import type { LevelDef, Point, Wall } from './types';

const CELL = 0.125;
/** Water this deep is a run-up. */
const RUN = 4.5;
/** A spring throws you this far to the side, with room to spare. */
const SPRING_REACH = 10;

export interface Reach {
  /** Everywhere a fish of this size and these abilities can swim to from `from`. `girth` over 1 asks for elbow room. */
  flood(from: Point, step: number, own: Owned, girth?: number): (p: Point) => boolean;
}

/** Walks a level the way a fish would. Only used by tests: it proves that nothing is out of reach and no one gets trapped. */
export function makeReach(level: LevelDef): Reach {
  const { left, right, bottom } = level.world;
  const field = makeField(level, true);
  const gates = level.gates ?? [];
  const top = Math.min(level.surface - 0.5, level.world.top);
  const W = Math.round((right - left) / CELL);
  const H = Math.round((top - bottom) / CELL);
  const room = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) room[j * W + i] = field.solid(left + i * CELL, bottom + j * CELL);
  const cell = ([x, y]: Point): number => Math.round((y - bottom) / CELL) * W + Math.round((x - left) / CELL);
  const at = (k: number): Point => [left + (k % W) * CELL, bottom + Math.floor(k / W) * CELL];

  type Ice = ReturnType<typeof chunksOf>;
  const ice = chunksOf(level.ice);

  /** Where you leap from on one side of a wall: at its spring, or the nearest place with a run-up. */
  const shore = (wall: Wall, side: number, r: number, whole: Ice): Point | undefined => {
    if (wall.spring) {
      const s = level.springs?.find((q) => (q.x - wall.x) * side > 0 && Math.abs(q.x - wall.x) < SPRING_REACH);
      return s && [s.x, level.surface - 1.5];
    }
    for (let d = 0.5; d < 12 + (wall.wide ?? 0); d += 0.5) {
      const x = wall.x + side * d;
      let clear = lidOver(whole, x, r) === 0;
      for (let y = 0.6; y <= RUN; y += 0.5) clear &&= field.solid(x, level.surface - y) > r;
      if (clear) return [x, level.surface - 1.5];
    }
    return undefined;
  };

  const flood = (from: Point, step: number, own: Owned, girth = 1): ((p: Point) => boolean) => {
    const r = bodyRadius(sizeOf(step)) * girth;
    const shut = level.crystals.filter((c) => !breaks(c, step, own));
    const whole = ice.filter((c) => c.need >= SOLID || !breaks(c, step, own));
    /** Stone doors whose plates have all been touched. */
    const rolled = new Set<number>();
    const open = (k: number): boolean => {
      if (k < 0 || k >= room.length || room[k]! < r) return false;
      const [x, y] = at(k);
      const lid = y > level.surface - 3 ? lidOver(whole, x, r) : 0;
      if (lid && y > level.surface - lid - r) return false;
      return !shut.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + r) && !gates.some((c, i) => !rolled.has(i) && Math.hypot(x - c.x, y - c.y) < c.r + r);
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
    const leaps = (level.walls ?? []).filter((w) => step >= w.need && (!w.high || w.spring || own.leap > 0)).map((w) => [shore(w, -1, r, whole), shore(w, 1, r, whole)].map((p) => (p ? nearest(cell(p), open) : undefined)));
    /** A pool on one side of a wall opens the pool on the other. */
    const over = (): boolean => leaps.some(([a, b]) => {
      const to = a === undefined || b === undefined || seen[a] === seen[b] ? undefined : seen[a] ? b : a;
      if (to === undefined) return false;
      seen[to] = 1;
      return queue.push(to) > 0;
    });
    /** A door that opens now lets the water on this side run on. */
    const roll = (): boolean => {
      const next = gates.flatMap((c, i) => (!rolled.has(i) && c.plates.every((p) => nearest(cell(p), (k) => seen[k] === 1) !== undefined) ? [i] : []));
      if (!next.length) return false;
      next.forEach((i) => rolled.add(i));
      for (let k = 0; k < seen.length; k++) if (seen[k] && next.some((i) => Math.hypot(at(k)[0] - gates[i]!.x, at(k)[1] - gates[i]!.y) < gates[i]!.r + r + CELL * 3)) queue.push(k);
      return true;
    };
    while (queue.length || roll() || over()) {
      const k = queue.pop();
      // A door may roll away far from any water reached so far.
      if (k === undefined) continue;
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
