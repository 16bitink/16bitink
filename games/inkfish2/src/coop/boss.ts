/**
 * The boss of a level for friends: a gentle giant under a crust of dark crystal. Three times the friends make it run into a crystal, bring light to the crack, and push the loose piece off together. Each piece asks for something new.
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
  /** The lamps whose light it wants, by their place in the level. Two: both at once, and each over somebody else. */
  readonly lamps: readonly number[];
  /** How often it has to crash before the crust cracks. */
  readonly crashes: number;
  /** Friends have to push from its left and from its right. */
  readonly sides: boolean;
  /** Seconds it lies still and waits for the light. Long, so nobody has to hurry. */
  readonly waits: number;
}
export const TRIALS: readonly Trial[] = [
  { lamps: [0], crashes: 1, sides: false, waits: 20 },
  { lamps: [0, 1], crashes: 1, sides: false, waits: 28 },
  { lamps: [2], crashes: 2, sides: true, waits: 24 },
];
export const trialOf = (round: number): Trial => TRIALS[Math.min(round, ROUNDS - 1)]!;
/** `hunts`: after you. `cracked`: lies still and waits for light. `loose`: a piece can be pushed off. `free`: it is over. */
export const BOSS_MOODS = ['hunts', 'cracked', 'loose', 'free'] as const;
export type BossMood = (typeof BOSS_MOODS)[number];
/** Seconds it lies still for the push. */
const LOOSE = 16;
/** With every piece that comes off it is this much lighter, and faster. */
const LIGHTER = 0.09;
/** How many friends the light has to pass. */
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
  /** Seconds left of lying still. */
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
/** The light for this piece as it runs now. The host asks whether it is done, every screen draws it. */
export function bossLight(solid: (x: number, y: number) => number, lamps: readonly (readonly [number, number])[], round: number, to: Spot, crew: readonly Shiner[], alone: boolean): LightWay {
  const [one, two] = trialOf(round).lamps.map((i) => ({ x: lamps[i]![0], y: lamps[i]![1] }));
  return two && !alone ? twinWays(solid, [one!, two], to, crew) : lightWay(solid, one!, to, crew, alone ? 1 : HANDS);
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
  function lie(mood: 'cracked' | 'loose', left: number): void {
    at = { ...at, mood, left, lit: mood === 'loose' ? 1 : 0 };
    push.reset();
    giant.stun(left);
  }
  function wake(round: number): void {
    // The same piece again needs only one more crash, however thick it is.
    const hits = round > at.round ? 0 : Math.min(at.hits, trialOf(round).crashes - 1);
    at = { ...at, hits, mood: round >= ROUNDS ? 'free' : 'hunts', round, left: 0, lit: 0 };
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
      const { crashes, waits } = trialOf(at.round);
      at = { ...at, hits: at.hits + 1 };
      if (at.hits >= crashes) lie('cracked', waits);
    },
    again() {
      at = { ...at, tries: at.tries + 1 };
      if (at.mood !== 'free') wake(at.round);
    },
    step(dt, all, free, alone) {
      if (at.mood !== 'cracked' && at.mood !== 'loose') return;
      const crew = all.filter((p) => free(p) && p.y < level.surface);
      if (at.mood === 'cracked') {
        const way = bossLight(locks.field.solid, lamps, at.round, giant.at, crew.map((p) => ({ id: p.id, x: p.x, y: p.y, mirror: p.skill === 'mirror' })), alone);
        // Whoever is left alone only has to catch the light: nobody can pass it on twice.
        const shines = alone ? way.ids.length > 0 : way.done;
        at = { ...at, lit: fill(at.lit, dt * DRINKS, shines), left: at.left - dt };
        if (at.lit >= 1) return lie('loose', LOOSE);
      } else {
        at = { ...at, left: at.left - dt };
        if (push.done(dt, crew, trialOf(at.round).sides, alone)) return wake(at.round + 1);
      }
      if (at.left <= 0) wake(at.round);
    },
  };
}
