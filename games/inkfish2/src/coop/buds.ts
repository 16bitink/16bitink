/** Night buds: they open only in the light of a friend with Lantern glow, and only another friend can wake them. Runs on the host's device; every screen asks `litBy` to draw them. No graphics here. */
import type { Point } from '../levels/types';
import { partySize } from '../party/rules';
import { clearLine, type Spot } from './light';
import type { Mate } from './team';

/** Lantern light reaches this far, and never through rock. */
export const SHINES = 9;
/** You wake an open bud from this near. */
const TOUCHES = 1.1;
/** It stays open this long after the light has gone, in seconds: nobody has to be exact. */
export const LINGERS = 1.6;

export interface Buds {
  /** Which of them are awake, by their place in the level. They stay awake. */
  readonly woken: readonly number[];
  readonly done: boolean;
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void;
}
/** Whether a lantern here lights a bud there. */
export const litBy = (solid: (x: number, y: number) => number, lantern: Spot, [x, y]: Point): boolean => Math.hypot(lantern.x - x, lantern.y - y) < SHINES && clearLine(solid, lantern, { x, y });

export function makeBuds(at: readonly Point[], solid: (x: number, y: number) => number): Buds {
  const buds = at.map((p) => ({ p, open: 0, woken: false }));
  return {
    get woken() {
      return buds.flatMap((b, i) => (b.woken ? [i] : []));
    },
    get done() {
      return buds.every((b) => b.woken);
    },
    step(dt, all, free, alone) {
      const here = all.filter(free);
      const lanterns = here.filter((p) => p.skill === 'lantern');
      for (const b of buds) {
        if (b.woken) continue;
        b.open = lanterns.some((p) => litBy(solid, p, b.p)) ? LINGERS : Math.max(0, b.open - dt);
        // Whoever is left alone may wake it by their own light.
        b.woken = b.open > 0 && here.some((p) => (alone || p.skill !== 'lantern') && Math.hypot(p.x - b.p[0], p.y - b.p[1]) < TOUCHES + partySize(p.points));
      }
    },
  };
}
