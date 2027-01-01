/** The predators of a hunt. Each keeps a feeding ground for itself and attacks whoever comes near, one at a time. With its health gone it leaves the ground to the friends. Runs on the host's device. No graphics here. */
import type { Field } from '../levels/field';
import { lipsOf } from '../logic/bodies';
import { lean } from '../party/crowd';
import { bites, partySize } from '../party/rules';
import { makeCoopGiant, type GiantAt } from './giant';
import type { CoopLevel } from './levels';
import type { Bait } from './quarry';
import type { Mate } from './team';
import { makeWounds, type Wounds } from './wounds';

/** It sees you from this far, and follows you this far from its ground to each side. */
const SEES = 13;
export const LEASH = 14;
/** What the food of its ground lies within. */
export const GROUND = 8;
/** With nobody to chase it eats a small fish now and then: from this near, and after so many seconds again. */
const SNACKS = { near: 10, every: 9, first: 4 } as const;
/** How near its lips must come to one, for size 1. */
const GULP = 0.8;
/** Small fish get numbers below those of players, and below `nobody` in messages. */
const idOf = (i: number): number => -2 - i;
/** Seconds it can still be seen once it has given up. */
export const LEAVES = 3.5;

export interface BeastAt { /** Health, 0 to 1. */ readonly left: number; /** Its tail can be bitten now. */ readonly soft: boolean; /** Who it is after. */ readonly after: number | null }
export interface Beast { readonly at: GiantAt; readonly size: number; readonly wounds: Wounds; /** It is out of the sea. */ readonly gone: boolean; /** Seconds it cannot bite. */ readonly rests: number; /** It caught somebody. */ fed(): void }
export interface Pack {
  readonly beasts: readonly Beast[];
  readonly view: readonly BeastAt[];
  step(dt: number, time: number, all: readonly Mate[], free: (p: Mate) => boolean, small?: readonly Bait[], gulp?: (beast: number, i: number) => void): void;
}
export function makePack(level: CoopLevel, field: Field, /** What the giant they come to help has left, 0 to 1. */ boss: () => number = () => 0): Pack {
  const { left, right } = level.world;
  const beasts = level.predators.map(({ x, y, size, health, joins = 1 }, i) => {
    const brain = makeCoopGiant({ surface: level.surface, hunt: true, giant: { nest: [x, y], left: Math.max(left + size * 3, x - LEASH), right: Math.min(right - size * 3, x + LEASH) } }, field, field.solid, { size, sees: SEES });
    return { brain, size, joins, wounds: makeWounds(brain, size, health ?? 1), leaving: 0, hungry: SNACKS.first + i * 2 };
  });
  type One = (typeof beasts)[number];
  const waits = (b: One): boolean => b.joins < 1 && b.wounds.left > 0 && boss() > b.joins;
  /** The small fish it goes for. A friend it can see is worth more. */
  function snack(b: One, dt: number, prey: readonly Mate[], small: readonly Bait[]): Bait | undefined {
    const { at } = b.brain;
    b.hungry = Math.max(0, b.hungry - dt);
    if (b.hungry > 0 || b.brain.rests > 0 || (at.after ?? -1) >= 0 || prey.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < SEES && (p.x - at.x) * at.dir > 0)) return undefined;
    const gap = (f: Bait): number => Math.hypot(f.x - at.x, f.y - at.y);
    return small.find((f) => idOf(f.i) === at.after && gap(f) < SNACKS.near) ?? small.filter((f) => gap(f) < SNACKS.near && (f.x - at.x) * at.dir > 0).sort((p, q) => gap(p) - gap(q))[0];
  }
  return {
    get beasts() {
      return beasts.map((b) => ({ at: b.brain.at, size: b.size, wounds: b.wounds, gone: b.leaving >= LEAVES || waits(b), rests: b.brain.rests, fed: () => b.brain.fed() }));
    },
    get view() {
      return beasts.map((b) => ({ left: b.wounds.left, soft: b.wounds.soft, after: b.wounds.left > 0 && (b.brain.at.after ?? -1) >= 0 ? b.brain.at.after : null }));
    },
    step(dt, time, all, free, small = [], gulp = () => undefined) {
      for (const [i, b] of beasts.entries()) {
        if (b.leaving >= LEAVES || waits(b)) continue;
        // What has outgrown it is no prey any more, and can eat it.
        const prey = all.filter((p) => free(p) && p.rest <= 0 && p.y < level.surface + 0.2 && bites(b.size, partySize(p.points)));
        b.wounds.step(dt, all, free);
        if (b.wounds.left <= 0) {
          b.leaving += dt;
          const near = [...all].sort((p, q) => Math.hypot(p.x - b.brain.at.x, p.y - b.brain.at.y) - Math.hypot(q.x - b.brain.at.x, q.y - b.brain.at.y))[0];
          b.brain.leave(dt, near?.x ?? b.brain.at.x - 1, level.world);
          continue;
        }
        const fish = snack(b, dt, prey, small);
        b.brain.step(dt, time, [...prey.map((p) => ({ id: p.id, x: p.x, y: p.y, size: partySize(p.points) })), ...(fish ? [{ id: idOf(fish.i), x: fish.x, y: fish.y, size: 0.3 }] : [])]);
        const { at } = b.brain;
        const lips = lipsOf(at, at.dir, lean(at), b.size);
        if (!fish || Math.hypot(lips.x - fish.x, lips.y - fish.y) > b.size * GULP) continue;
        // While it swallows it cannot bite, and its tail is open.
        b.brain.fed();
        b.hungry = SNACKS.every;
        gulp(i, fish.i);
      }
    },
  };
}
