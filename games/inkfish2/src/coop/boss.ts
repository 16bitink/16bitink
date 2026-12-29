/**
 * The boss of a level for friends: a gentle giant under a crust of dark crystal. Three times the friends make it run into a crystal and push a piece off together. The second and third piece need light from lamps before they come loose.
 * Once it has crashed it lies still until they are done: nobody has to hurry, and nothing is lost.
 * Runs on the host's device. No graphics here.
 */
import type { Point } from '../levels/types';
import { partySize } from '../party/rules';
import { GIANT_SIZE, SETTLES, type CoopGiant } from './giant';
import type { CoopLevel } from './levels';
import { fill, lightWay, twinWays, type LightWay, type Shiner, type Spot } from './light';
import { PUSHES, type Locks } from './locks';
import type { SeedAt } from './seed';
import type { Mate } from './team';

/** So many pieces of crust it has. */
export const ROUNDS = 3;
/** What each piece asks for. */
export interface Trial {
  /** So many lamps have to shine on it, the ones nearest to where it lies. Two: both at once, and each over somebody else. */
  readonly lamps: 0 | 1 | 2;
  /** Friends have to push from its left and from its right. */
  readonly sides: boolean;
}
export const TRIALS: readonly Trial[] = [
  { lamps: 0, sides: false },
  { lamps: 1, sides: false },
  { lamps: 2, sides: true },
];
export const trialOf = (round: number): Trial => TRIALS[Math.min(round, ROUNDS - 1)]!;
/** `hunts`: after you. `cracked`: lies still and waits for light. `loose`: a piece can be pushed off. `free`: it is over. */
export const BOSS_MOODS = ['hunts', 'cracked', 'loose', 'free'] as const;
export type BossMood = (typeof BOSS_MOODS)[number];
/** It is held down again and again while it lies there, for this many seconds at a time. */
const HELD = 1;
/** With every piece that comes off it is this much lighter, and faster. */
const LIGHTER = 0.09;
/** How many friends have to push. */
export const HANDS = 2;
/** The crack fills more slowly than a lamp, so everybody sees the light run. */
const DRINKS = 0.5;
/** This near its body you push. */
const TOUCH = 0.7;

export interface BossAt {
  readonly mood: BossMood;
  /** Pieces that are off. */
  readonly round: number;
  /** Crashes that count for this piece. They are never lost again. */
  readonly hits: number;
  /** How much light the crack has, 0 to 1. */
  readonly lit: number;
  /** Seconds left of lying still, where there is an end to it. */
  readonly left: number;
  /** How often everybody was caught here and it let them go. */
  readonly tries: number;
}
export interface CoopBoss {
  readonly at: BossAt;
  /** The great seed it wants, if it wants one. */
  readonly seed?: SeedAt;
  /** It ran into a crystal. */
  crashed(): void;
  /** Everybody was caught: the same piece again. */
  again(): void;
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void;
}
/** The lamps that shine for this piece, by their place in the level: the ones nearest to where it lies, so they are never out of reach. */
export function lampsFor(lamps: readonly Point[], round: number, to: Spot): readonly number[] {
  const far = (i: number): number => Math.hypot(lamps[i]![0] - to.x, lamps[i]![1] - to.y);
  return lamps.map((_, i) => i).sort((a, b) => far(a) - far(b)).slice(0, trialOf(round).lamps).sort((a, b) => a - b);
}
/** The light for this piece as it runs now. The host asks whether it is done, every screen draws it. */
export function bossLight(solid: (x: number, y: number) => number, lamps: readonly Point[], round: number, to: Spot, crew: readonly Shiner[], alone: boolean): LightWay {
  const [one, two] = lampsFor(lamps, round, to).map((i) => ({ x: lamps[i]![0], y: lamps[i]![1] }));
  if (!one) return { links: [], ids: [], done: true };
  if (two && !alone) return twinWays(solid, [one, two], to, crew);
  // Whoever is alone needs only one of them, no matter which.
  const ways = [one, ...(two ? [two] : [])].map((from) => lightWay(solid, from, to, crew));
  return ways.find((w) => w.done) ?? ways.find((w) => w.links.length > 0) ?? ways[0]!;
}
/** Whether somebody of this size is right at its body, which is longer than it is high. */
export const atBody = (boss: { readonly x: number; readonly y: number }, p: { readonly x: number; readonly y: number }, size: number): boolean =>
  Math.hypot((p.x - boss.x) / (GIANT_SIZE * 1.7 + size + TOUCH), (p.y - boss.y) / (GIANT_SIZE * 0.6 + size + TOUCH)) < 1;

/** Friends who push at its body. Says whether enough of them do so together. `sides`: from the left and from the right. */
export function makePush(giant: CoopGiant): { reset(): void; done(dt: number, crew: readonly Mate[], sides: boolean, alone: boolean): boolean } {
  /** Who pushes, from which side, and for how much longer that counts. */
  let pushes: ReadonlyMap<number, { readonly left: number; readonly side: number }> = new Map();
  return {
    reset: () => void (pushes = new Map()),
    done(dt, crew, sides, alone) {
      pushes = new Map([
        ...[...pushes].flatMap(([id, p]) => (p.left > dt ? [[id, { ...p, left: p.left - dt }] as const] : [])),
        ...crew.filter((p) => atBody(giant.at, p, partySize(p.points))).map((p) => [p.id, { left: PUSHES, side: Math.sign(p.x - giant.at.x) || 1 }] as const),
      ]);
      const both = !sides || new Set([...pushes.values()].map((p) => p.side)).size > 1;
      return pushes.size > 0 && (alone || (pushes.size >= HANDS && both));
    },
  };
}
export function makeCoopBoss(level: CoopLevel, lamps: readonly Point[], giant: CoopGiant, locks: Locks): CoopBoss {
  let at: BossAt = { mood: 'hunts', round: 0, hits: 0, lit: 0, left: 0, tries: 0 };
  const push = makePush(giant);
  function lie(mood: 'cracked' | 'loose'): void {
    at = { ...at, mood, lit: mood === 'loose' ? 1 : 0 };
    push.reset();
    giant.stun(HELD);
  }
  function wake(round: number): void {
    at = { ...at, hits: 0, mood: round >= ROUNDS ? 'free' : 'hunts', round, left: 0, lit: 0 };
    giant.stun(round >= ROUNDS ? 0 : SETTLES);
    giant.hurry(1 + round * LIGHTER);
    locks.mend();
  }
  return {
    get at() {
      return at;
    },
    crashed() {
      if (at.mood !== 'hunts') return;
      at = { ...at, hits: 1 };
      lie(trialOf(at.round).lamps ? 'cracked' : 'loose');
    },
    again() {
      at = { ...at, tries: at.tries + 1 };
      if (at.mood !== 'free') wake(at.round);
    },
    step(dt, all, free, alone) {
      if (at.mood !== 'cracked' && at.mood !== 'loose') return;
      giant.stun(HELD);
      const crew = all.filter((p) => free(p) && p.y < level.surface);
      if (at.mood === 'cracked') {
        const way = bossLight(locks.field.solid, lamps, at.round, giant.at, crew.map((p) => ({ id: p.id, x: p.x, y: p.y, mirror: p.skill === 'mirror' })), alone);
        at = { ...at, lit: fill(at.lit, dt * DRINKS, way.done) };
        if (at.lit >= 1) lie('loose');
      } else if (push.done(dt, crew, trialOf(at.round).sides, alone)) wake(at.round + 1);
    },
  };
}
