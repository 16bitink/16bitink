/** Bubble springs that only blow while a friend stays at one of their plates. Runs on the host's device. No graphics here. */
import { partySize } from '../party/rules';
import type { Point } from '../levels/types';
import type { CoopLevel } from './levels';
import { GLOWS, PLATE_REACH } from './locks';
import type { Mate } from './team';

/** `springs` are places in the level's own list of springs. A spring no breath names blows all the time. */
export interface BreathDef { readonly plates: readonly Point[]; readonly springs: readonly number[] }
export interface Breaths {
  /** Which springs blow, one for each spring of the level. */
  readonly on: readonly boolean[];
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, awake: (p: Mate) => boolean): void;
}

/** A spring this near to a tall root is there to throw you over it. */
const BESIDE = 9;

/** `laid`: which stoppers lie in their nests. */
export function makeBreaths(level: CoopLevel, laid: () => readonly boolean[] = () => []): Breaths {
  /** Which pool this is, counted by the tall roots left of it. */
  const pool = (x: number): number => (level.walls ?? []).filter((w) => w.x < x).length;
  const breaths = (level.breaths ?? []).map((b) => {
    const at = b.springs.map((i) => level.springs![i]!.x);
    return { ...b, blows: 0, pools: at.map(pool), leapt: (level.walls ?? []).some((w) => w.high && at.some((x) => Math.abs(x - w.x) < BESIDE)) };
  });
  return {
    get on() {
      const lies = laid();
      const lets = (i: number): boolean => (level.stoppers ?? []).every((s, k) => (lies[k] ? !s.shuts.includes(i) : !s.wakes.includes(i)));
      return (level.springs ?? []).map((_, i) => lets(i) && breaths.every((b) => !b.springs.includes(i) || b.blows > 0));
    },
    step(dt, all, free, awake) {
      const here = all.filter(awake);
      for (const b of breaths) {
        const held = b.plates.some(([x, y]) => all.some((p) => free(p) && Math.hypot(p.x - x, p.y - y) < PLATE_REACH + partySize(p.points)));
        // Friends beside it, and nobody in any pool that has a plate for it: nobody could ever come on, so it blows by itself. Where High leap goes over, that friend can always help.
        const helpless = here.length < 2 || (!b.leapt && here.some((p) => b.pools.includes(pool(p.x))) && !b.plates.some(([x]) => here.some((p) => pool(p.x) === pool(x))));
        b.blows = held || helpless ? GLOWS : Math.max(0, b.blows - dt);
      }
    },
  };
}
