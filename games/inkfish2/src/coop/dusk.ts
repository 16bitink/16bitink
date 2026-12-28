/**
 * The boss of the drowned forest: a gentle giant that lost its light and swims after every lantern. The friends wake the buds on its back, throw it up with a spring and push its old roots off, and give it back the great seed.
 * Runs on the host's device. No graphics here.
 */
import type { Point } from '../levels/types';
import { partySize } from '../party/rules';
import { atBody, makePush, ROUNDS, type BossAt, type CoopBoss } from './boss';
import { GIANT_SIZE, SETTLES, type CoopGiant } from './giant';
import type { CoopLevel } from './levels';
import { clearLine } from './light';
import { makeSeed } from './seed';
import type { Mate } from './team';

/** Buds on its back. */
export const BACK_BUDS = 3;
/** Lantern light opens them from this near its middle. */
export const GLEAMS = 15;
/** After one bud the next opens only this many seconds later: time to swim off and come again. */
const NAPS = 2;
/** This far behind its middle and farther you are at its back, not at its mouth. */
const BACK = 0.8;
/** A spring lifts it from this much farther than its own width. */
const CATCHES = 2.2;
/** Seconds it lies at the surface: for the push, and for the seed. Long, so nobody has to hurry. */
const FLOATS = 18;
const DAZED = 34;
/** The seed is there once it is this near to its middle. */
const GIVES = GIANT_SIZE + 1.9;
const LIGHTER = 0.06;
/** Its seed belongs to no nest. */
const NOWHERE: Point = [1e5, 1e5];

export function makeDusk(level: CoopLevel, seedAt: Point, giant: CoopGiant, solid: (x: number, y: number) => number, blows: () => readonly boolean[]): CoopBoss {
  const seed = makeSeed({ at: seedAt, nest: NOWHERE }, { solid }, level.surface);
  const push = makePush(giant);
  let at: BossAt = { mood: 'hunts', round: 0, hits: 0, lit: 0, left: 0, tries: 0 };
  let nap = 0;
  function wake(round: number): void {
    at = { ...at, mood: round >= ROUNDS ? 'free' : 'hunts', round, hits: round > at.round ? 0 : at.hits, lit: 0, left: 0 };
    giant.stun(round >= ROUNDS ? 0 : SETTLES);
    giant.hurry(1 + round * LIGHTER);
  }
  function thrown(): void {
    const left = at.round === 1 ? FLOATS : DAZED;
    at = { ...at, mood: at.round === 1 ? 'loose' : 'cracked', left, lit: 0 };
    push.reset();
    giant.toss(left);
  }
  const atBack = (p: Mate): boolean => (giant.at.x - p.x) * giant.at.dir > BACK && atBody(giant.at, p, partySize(p.points));
  function tendBuds(dt: number, crew: readonly Mate[], alone: boolean): void {
    nap = Math.max(0, nap - dt);
    const lit = nap <= 0 && (alone || crew.some((p) => p.skill === 'lantern' && Math.hypot(p.x - giant.at.x, p.y - giant.at.y) < GLEAMS && clearLine(solid, p, giant.at)));
    at = { ...at, lit: lit ? 1 : 0 };
    if (!lit || !crew.some((p) => (alone || p.skill !== 'lantern') && atBack(p))) return;
    nap = NAPS;
    at = { ...at, hits: at.hits + 1, lit: 0 };
    if (at.hits >= BACK_BUDS) wake(1);
  }
  const overSpring = (): boolean => blows().some((on, i) => on && Math.abs(level.springs![i]!.x - giant.at.x) < level.springs![i]!.half + CATCHES);
  return {
    get at() {
      return at;
    },
    get seed() {
      return at.mood === 'free' ? { x: giant.at.x, y: giant.at.y, hands: 0 } : seed.at;
    },
    crashed: () => undefined,
    again() {
      at = { ...at, tries: at.tries + 1 };
      if (at.mood !== 'free') wake(at.round);
    },
    step(dt, all, free, alone) {
      if (at.mood === 'free') return;
      seed.step(dt, all, free, alone);
      const crew = all.filter((p) => free(p) && p.y < level.surface);
      if (at.mood === 'hunts') {
        if (at.round === 0) return tendBuds(dt, crew, alone);
        if (giant.rests <= 0 && overSpring()) thrown();
        return;
      }
      at = { ...at, left: at.left - dt };
      if (at.mood === 'loose' ? push.done(dt, crew, true, alone) : Math.hypot(seed.at.x - giant.at.x, seed.at.y - giant.at.y) < GIVES) return wake(at.round + 1);
      if (at.left <= 0) wake(at.round);
    },
  };
}
