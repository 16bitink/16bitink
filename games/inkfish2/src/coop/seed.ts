/** A great seed that is too heavy for one: it follows two friends who keep beside it, and has to be laid into its nest. Runs on the host's device. No graphics here. */
import { pushOut } from '../levels/push';
import type { Field } from '../levels/field';
import type { Point } from '../levels/types';
import { partySize } from '../party/rules';
import type { Mate } from './team';

export interface SeedDef { readonly at: Point; readonly nest: Point; /** Let go, it rises to the surface instead of sinking. */ readonly floats?: true }
/** `shuts` and `wakes` are places in the level's own list of springs. Two who carry the seed are heavy enough to sink against the stream. */
export interface StopperDef { readonly seed: SeedDef; readonly shuts: readonly number[]; readonly wakes: readonly number[] }
export interface SeedAt { readonly x: number; readonly y: number; /** How many have hold of it. */ readonly hands: number }
/** Radius of the seed. */
export const SEED = 1;
/** You take hold of it from this near, and lose it from this far, from its edge to yours. */
export const GRIP = 1.6;
export const SLIPS = 4.2;
export const NEST_WIDE = 1.8;
/** Units a second. You swim 6.6. */
const FOLLOWS = 5.4;
const PULL = 3.4;
const DRIFTS = 1.7;
const EASE = 6;

export interface Seed { readonly at: SeedAt; readonly home: boolean; step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void }
/** `inStream`: where bubbles carry a seed up that nobody holds, so it never falls into a shaft by itself. */
export function makeSeed({ at: [ax, ay], nest: [nx, ny], floats }: SeedDef, field: Pick<Field, 'solid'>, surface: number, inStream: (x: number, y: number) => boolean = () => false): Seed {
  const s = { x: ax, y: ay, vx: 0, vy: 0 };
  let holders: ReadonlySet<number> = new Set();
  let home = false;
  return {
    get at() {
      return { x: s.x, y: s.y, hands: holders.size };
    },
    get home() {
      return home;
    },
    step(dt, all, free, alone) {
      if (home) return;
      const hands = all.filter((p) => free(p) && p.y < surface && Math.hypot(p.x - s.x, p.y - s.y) < SEED + partySize(p.points) + (holders.has(p.id) ? SLIPS : GRIP));
      holders = new Set(hands.map((p) => p.id));
      const carried = hands.length >= (alone ? 1 : 2);
      const mean = (of: (p: Mate) => number): number => hands.reduce((n, p) => n + of(p), 0) / hands.length;
      let [wx, wy] = [0, floats || inStream(s.x, s.y) ? DRIFTS : -DRIFTS];
      if (carried) {
        [wx, wy] = [(mean((p) => p.x) - s.x) * PULL, (mean((p) => p.y) - s.y) * PULL];
        const k = Math.min(1, FOLLOWS / (Math.hypot(wx, wy) || 1));
        [wx, wy] = [wx * k, wy * k];
      }
      s.vx += (wx - s.vx) * Math.min(1, dt * EASE);
      s.vy += (wy - s.vy) * Math.min(1, dt * EASE);
      s.x += s.vx * dt;
      s.y = Math.min(surface - SEED - 0.4, s.y + s.vy * dt);
      pushOut(field.solid, s, 0, 0, SEED);
      if (Math.hypot(s.x - nx, s.y - ny) >= NEST_WIDE) return;
      home = true;
      holders = new Set();
      Object.assign(s, { x: nx, y: ny });
    },
  };
}
