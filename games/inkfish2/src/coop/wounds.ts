/** How much a predator or a giant can take on a hunt. Nobody can swallow it, but its tail can be bitten: the bigger you are, the more that hurts. With nothing left it gives up and swims off. Runs on the host's device. No graphics here. */
import { lipsOf } from '../logic/bodies';
import { lean } from '../party/crowd';
import { partySize, stepFor } from '../party/rules';
import type { CoopGiant, GiantAt } from './giant';
import type { Mate } from './team';

/** How far behind its middle the tail is, for size 1, and how near to it your mouth must be. */
const BEHIND = 1.55;
const NEAR = { size: 0.5, more: 0.9 } as const;
/** It flinches for a moment, and then turns to whoever did it. */
const STARTLED = 0.7;
/** It thrashes for so long after a bite that nobody gets at its tail. */
export const THRASHES = 2;
const CHEWS = 1.3;
/** A bad wound makes it this much slower at the most. */
const SLOWER = 0.2;
/** More friends bite more often, so each bite counts less from the third friend on. */
const CROWD = 0.3;

export const tailOf = (g: Pick<GiantAt, 'x' | 'y' | 'dir'>, size: number): { readonly x: number; readonly y: number } => ({ x: g.x - g.dir * size * BEHIND, y: g.y });
/** What a bite of a fish with so much food takes off, in a team of so many. */
export const biteOf = (points: number, friends: number): number => stepFor(points) / (1 + Math.max(0, friends - 2) * CROWD);
const atTail = (p: Mate, g: GiantAt, size: number): boolean => {
  const lips = lipsOf(p, p.dir, lean(p), partySize(p.points));
  const t = tailOf(g, size);
  return Math.hypot(lips.x - t.x, lips.y - t.y) < size * NEAR.size + NEAR.more;
};

export interface Wounds {
  /** 1 unhurt, 0 beaten. */
  readonly left: number;
  /** Its tail can be bitten now. */
  readonly soft: boolean;
  /** Somebody swallowed it: they had grown bigger than it. */
  end(): void;
  /** Who bites its tail now, if anybody does. */
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean): Mate | undefined;
}
export function makeWounds(beast: CoopGiant, size: number, health: number, /** When its hide is too hard to bite at other times. */ open?: () => boolean): Wounds {
  let left = health;
  let thrashes = 0;
  /** One that sees stars does not thrash: everybody can bite it, each with a moment between two bites. */
  const chews = new Map<number, number>();
  return {
    get left() {
      return left / health;
    },
    get soft() {
      return left > 0 && thrashes <= 0 && (open?.() ?? true);
    },
    end: () => void (left = 0),
    step(dt, all, free) {
      thrashes = Math.max(0, thrashes - dt);
      for (const [id, wait] of chews) if (wait <= dt) chews.delete(id); else chews.set(id, wait - dt);
      if (left <= 0 || thrashes > 0 || open?.() === false) return undefined;
      const by = all.find((p) => free(p) && p.rest <= 0 && !chews.has(p.id) && atTail(p, beast.at, size));
      if (!by) return undefined;
      left = Math.max(0, left - biteOf(by.points, all.length));
      if (open) chews.set(by.id, CHEWS);
      else thrashes = THRASHES;
      if (left <= 0) return by;
      // It sees stars, and feels nothing yet.
      if (open) return by;
      beast.stun(STARTLED);
      beast.anger(by.id);
      beast.hurry(1 - SLOWER * (1 - left / health));
      return by;
    },
  };
}
