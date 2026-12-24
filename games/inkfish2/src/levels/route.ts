import type { Owned } from '../logic/evolve';
import { chunksOf, lidOver, SOLID } from '../logic/ice';
import { bodyRadius, breaks, pushOn, sizeOf, swimSpeed } from '../logic/growth';
import { currentAt, type Field } from './field';
import type { LevelDef, Point, Wall } from './types';

const CELL = 0.5;
/** Tunnels leave more room than this, and a grid never fits a cave exactly. */
const SQUEEZE = 0.8;
/** How far to the side of a wall you may fly, and how high: by yourself, and off a spring. */
const LEAP_WIDE = 9;
const LEAP_HIGH = 5;
const SPRING_HIGH = 8;
/** The arrow looks this far ahead along the way. */
const AHEAD = 7;
const NEAR = 4;

export interface Shut { readonly x: number; readonly y: number; readonly r: number }
export interface Way {
  /** Which of the targets is the closest by the way you must swim. */
  readonly target: number;
  /** A spot ahead that you can go straight to. */
  readonly ahead: Point;
  /** Length of the way that is left. */
  readonly left: number;
  /** The way leads out of the water here: which side to come down on. */
  readonly over?: { readonly side: number; readonly spring: boolean };
}
export interface Routes {
  /** Finds the ways to the nearest target from everywhere, for a fish of this size. `shut` are the crystals it cannot break. */
  to(targets: readonly Point[], step: number, own: Owned, shut: readonly Shut[]): (from: Point) => Way | undefined;
}

/** Ways through a level: round rocks, through caves, and over the roots you can leap. */
export function makeRoutes(level: LevelDef, field: Field): Routes {
  const { left, right, bottom, top } = level.world;
  const water = Math.min(level.surface - 0.5, top);
  const walls = level.walls ?? [];
  const W = Math.ceil((right - left) / CELL);
  const H = Math.ceil((walls.length ? level.surface + SPRING_HIGH - bottom : water - bottom) / CELL);
  const at = (k: number): Point => [left + (k % W) * CELL, bottom + Math.floor(k / W) * CELL];
  const cell = ([x, y]: Point): number => {
    const i = Math.max(0, Math.min(W - 1, Math.round((x - left) / CELL)));
    return Math.max(0, Math.min(H - 1, Math.round((y - bottom) / CELL))) * W + i;
  };
  const room = Float32Array.from({ length: W * H }, (_, k) => field.solid(...at(k)));
  const wet = (y: number): boolean => y <= water;
  const wallAt = (x: number, y: number, step: number): Wall | undefined =>
    walls.find((w) => step >= w.need && Math.abs(x - w.x) < LEAP_WIDE + (w.wide ?? 0) && y < level.surface + (w.spring ? SPRING_HIGH : LEAP_HIGH));
  const onSpring = (x: number): boolean => (level.springs ?? []).some((s) => Math.abs(x - s.x) <= s.half);

  const ice = chunksOf(level.ice);

  const to: Routes['to'] = (targets, step, own, shut) => {
    const whole = ice.filter((c) => c.need >= SOLID || !breaks(c, step, own));
    const r = bodyRadius(sizeOf(step)) * SQUEEZE;
    const open = (k: number): boolean => {
      if (room[k]! < r) return false;
      const [x, y] = at(k);
      return (wet(y) || wallAt(x, y, step) !== undefined) && !shut.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + r);
    };
    /** Whether you can go from one cell to the one beside it. */
    const passes = (from: number, into: number): boolean => {
      const [x, y] = at(from);
      const [nx, ny] = at(into);
      // Only a spring throws you high enough for the tallest roots.
      if (wet(y) && !wet(ny) && wallAt(nx, ny, step)?.spring && !onSpring(x)) return false;
      // Out through a hole or thin ice only.
      if (whole.length && wet(y) !== wet(ny) && lidOver(whole, x, r)) return false;
      const c = currentAt(level.currents, x, y);
      return !c || nx === x || Math.sign(c.push) === Math.sign(nx - x) || swimSpeed(own) >= Math.abs(pushOn(c, step, own)) + 0.5;
    };
    const near = (p: Point, ok: (k: number) => boolean): number | undefined => {
      const k = cell(p);
      let best: number | undefined;
      let far = Infinity;
      for (let a = -NEAR; a <= NEAR; a++) {
        for (let b = -NEAR; b <= NEAR; b++) {
          const m = k + a * W + b;
          if (m < 0 || m >= W * H || Math.abs((m % W) - (k % W)) > NEAR || Math.hypot(a, b) >= far || !ok(m)) continue;
          far = Math.hypot(a, b);
          best = m;
        }
      }
      return best;
    };
    const far = new Int32Array(W * H).fill(-1);
    const whose = new Int16Array(W * H).fill(-1);
    const queue: number[] = [];
    targets.forEach((p, i) => {
      const k = near(p, open);
      if (k === undefined || far[k] === 0) return;
      far[k] = 0;
      whose[k] = i;
      queue.push(k);
    });
    // Walks backwards from the targets, so every cell learns the way to the nearest one.
    for (let h = 0; h < queue.length; h++) {
      const k = queue[h]!;
      const i = k % W;
      for (const m of [i ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) {
        if (m < 0 || m >= W * H || far[m]! >= 0 || !open(m) || !passes(m, k)) continue;
        far[m] = far[k]! + 1;
        whose[m] = whose[k]!;
        queue.push(m);
      }
    }
    const straight = ([ax, ay]: Point, [bx, by]: Point): boolean => {
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.4);
      for (let i = 1; i <= n; i++) if (field.solid(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n) < r * 0.6) return false;
      return true;
    };
    return (from) => {
      let k = near(from, (m) => far[m]! >= 0);
      if (k === undefined) return undefined;
      const way = { target: whose[k]!, left: far[k]! * CELL };
      const next = (here: number): number | undefined => [here + 1, here - 1, here + W, here - W].find((m) => m >= 0 && m < W * H && far[m] === far[here]! - 1 && passes(here, m));
      let ahead = at(k);
      for (let i = 0; i < AHEAD / CELL && far[k]! > 0; i++) {
        const on = next(k);
        if (on === undefined) break;
        k = on;
        if (i > 1 && !straight(from, at(k))) break;
        ahead = at(k);
      }
      if (wet(ahead[1])) return { ...way, ahead };
      let land = cell(ahead);
      for (let on: number | undefined = land; on !== undefined && !wet(at(land)[1]); on = next(land)) land = on;
      return { ...way, ahead, over: { side: Math.sign(at(land)[0] - from[0]) || 1, spring: wallAt(...ahead, step)?.spring ?? false } };
    };
  };
  return { to };
}
