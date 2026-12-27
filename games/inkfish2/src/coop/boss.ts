/**
 * The boss of a level for friends: a gentle giant under a crust of dark crystal. Three times the friends make it run into a crystal, bring light to the crack, and push the loose piece off together.
 * Runs on the host's device. No graphics here.
 */
import { partySize } from '../party/rules';
import { GIANT_SIZE, SETTLES, type CoopGiant } from './giant';
import type { CoopLevel } from './levels';
import { fill, lightWay } from './light';
import { PUSHES, type Locks } from './locks';
import type { Mate } from './team';

/** So many pieces of crust it has. */
export const ROUNDS = 3;
/** `hunts`: after you. `cracked`: lies still and waits for light. `loose`: a piece can be pushed off. `free`: it is over. */
export const BOSS_MOODS = ['hunts', 'cracked', 'loose', 'free'] as const;
export type BossMood = (typeof BOSS_MOODS)[number];
/** Seconds it lies still, first for the light and then for the push. Long, so nobody has to hurry. */
const CRACKED = 20;
const LOOSE = 16;
/** With every piece that comes off it is this much lighter, and faster. */
const LIGHTER = 0.09;
/** How many friends the light has to pass. */
const HANDS = 2;
/** The crack fills more slowly than a lamp, so everybody sees the light run. */
const DRINKS = 0.5;
/** This near its body you push. */
const TOUCH = 0.7;

export interface BossAt {
  readonly mood: BossMood;
  /** Pieces that are off. */
  readonly round: number;
  /** How much light the crack has, 0 to 1. */
  readonly lit: number;
  /** Seconds left of lying still. */
  readonly left: number;
  /** How often everybody was caught here and it let them go. */
  readonly tries: number;
}
export interface CoopBoss {
  readonly at: BossAt;
  /** It ran into a crystal. */
  crashed(): void;
  /** Everybody was caught: the same piece again. */
  again(): void;
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void;
}
/** The lamp whose light is wanted for this piece. */
export const lampFor = (lamps: readonly (readonly [number, number])[], round: number): readonly [number, number] => lamps[round % lamps.length]!;
/** Whether somebody of this size is right at its body, which is longer than it is high. */
export const atBody = (boss: { readonly x: number; readonly y: number }, p: { readonly x: number; readonly y: number }, size: number): boolean =>
  Math.hypot((p.x - boss.x) / (GIANT_SIZE * 1.7 + size + TOUCH), (p.y - boss.y) / (GIANT_SIZE * 0.6 + size + TOUCH)) < 1;

export function makeCoopBoss(level: CoopLevel, giant: CoopGiant, locks: Locks): CoopBoss {
  const { lamps } = level.boss!;
  let at: BossAt = { mood: 'hunts', round: 0, lit: 0, left: 0, tries: 0 };
  /** Who pushes, and for how much longer that counts. */
  let pushes: ReadonlyMap<number, number> = new Map();
  function lie(mood: 'cracked' | 'loose', left: number): void {
    at = { ...at, mood, left, lit: mood === 'loose' ? 1 : 0 };
    pushes = new Map();
    giant.stun(left);
  }
  function wake(round: number): void {
    at = { ...at, mood: round >= ROUNDS ? 'free' : 'hunts', round, left: 0, lit: 0 };
    giant.stun(round >= ROUNDS ? 0 : SETTLES);
    giant.hurry(1 + round * LIGHTER);
    locks.mend();
  }
  return {
    get at() {
      return at;
    },
    crashed() {
      if (at.mood === 'hunts') lie('cracked', CRACKED);
    },
    again() {
      at = { ...at, tries: at.tries + 1 };
      if (at.mood !== 'free') wake(at.round);
    },
    step(dt, all, free, alone) {
      if (at.mood !== 'cracked' && at.mood !== 'loose') return;
      const crew = all.filter((p) => free(p) && p.y < level.surface);
      if (at.mood === 'cracked') {
        const [x, y] = lampFor(lamps, at.round);
        const way = lightWay(locks.field.solid, { x, y }, giant.at, crew.map((p) => ({ id: p.id, x: p.x, y: p.y, mirror: p.skill === 'mirror' })));
        // Whoever is left alone only has to catch the light: nobody can pass it on twice.
        const shines = alone ? way.ids.length > 0 : way.done && way.ids.length >= HANDS;
        at = { ...at, lit: fill(at.lit, dt * DRINKS, shines), left: at.left - dt };
        if (at.lit >= 1) return lie('loose', LOOSE);
      } else {
        at = { ...at, left: at.left - dt };
        pushes = new Map([
          ...[...pushes].flatMap(([id, left]) => (left > dt ? [[id, left - dt] as const] : [])),
          ...crew.filter((p) => atBody(giant.at, p, partySize(p.points))).map((p) => [p.id, PUSHES] as const),
        ]);
        if (pushes.size >= (alone ? 1 : HANDS)) return wake(at.round + 1);
      }
      if (at.left <= 0) wake(at.round);
    },
  };
}
