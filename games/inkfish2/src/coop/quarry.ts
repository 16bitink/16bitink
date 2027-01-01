/**
 * What a team hunts for when it is not a predator: fish and flying animals that one friend alone hardly gets.
 * - A dart is faster than anybody. Only when friends come from two sides it does not know where to go, and slows down.
 * - A flying animal stays out of reach, until small fish near the surface tempt it down. It sits on the water to eat, and sees only what is before it.
 * - A thornfish is too spiny to bite. A snap flower does not mind: driven into one it is held and goes soft, and can be eaten.
 * - Shoals and the fish that hide in sponges have files of their own: shoal.ts and hiders.ts.
 * Runs on the host's device. No graphics here.
 */
import { makeHiders } from './hiders';
import { clearLine, type Spot } from './light';
import { makeShoals } from './shoal';
import { pushOut } from '../levels/push';
import type { Field } from '../levels/field';
import type { LevelDef, Point } from '../levels/types';
import { lipsOf } from '../logic/bodies';
import { lean } from '../party/crowd';
import { partySize } from '../party/rules';
import type { Mate } from './team';

export type QuarryKind = 'dart' | 'bird' | 'thorn' | 'shoal' | 'hider';
export interface QuarryDef { readonly kind: QuarryKind; /** Where each one lives. */ readonly at: readonly Point[]; /** Where snap flowers hold their mouths open. */ readonly flowers?: readonly Point[]; /** Sponges to hide in, two for each. */ readonly holes?: readonly Point[] }
/** `torn`: friends on two sides, and it does not know where to go. `sits`: on the water with its meal. `held`: in a snap flower. `hid`: in a sponge. */
export const QUARRY_MOODS = ['calm', 'flees', 'torn', 'dives', 'sits', 'held', 'hid', 'caught'] as const;
export type QuarryMood = (typeof QUARRY_MOODS)[number];
/** `fish`: it holds one that can be eaten. `shut`: it has somebody, or rests. */
export const FLOWER_MOODS = ['open', 'fish', 'shut'] as const;
export type FlowerMood = (typeof FLOWER_MOODS)[number];
export interface QuarryAt extends Spot { readonly vx: number; readonly vy: number; readonly mood: QuarryMood; /** How much of a shoal is left, 0 to 1. */ readonly share: number }
export interface QuarryView { readonly all: readonly QuarryAt[]; readonly flowers: readonly FlowerMood[] }

export const QUARRY_SIZE: Readonly<Record<QuarryKind, number>> = { dart: 0.52, bird: 0.5, thorn: 0.55, shoal: 0.3, hider: 0.5 };
/** A dart minds you from this far. You swim 6.6. */
const SEES = 12;
const FAST = 9.5;
/** Cornered by one, it bolts past in a wide bow. */
const BOLT = { near: 6, speed: 17 } as const;
const BERTH = 3.2;
/** The ends of the sea are no place to flee to, and neither is the water right under the surface. */
const ENDS = 14;
const LID = 4.5;
const STROLL = 2.6;
/** Two friends this near on two sides of it, at least this far round from each other, and for how long it is lost then. */
export const CLOSE = 12;
const OPPOSITE = (90 * Math.PI) / 180;
const TORN = { speed: 3.4, lasts: 1 } as const;
/** With nobody to help, it tires after so many seconds of flight, for so long. */
const TIRES = { after: 7, for: 6, speed: 3.2 } as const;
/** It gets its breath back more slowly than it loses it. */
const RECOVERS = 0.2;
/** A thornfish trusts its spines: it moves off only when you are near, and not fast. */
const MINDS = 6;
const WADDLE = 5.2;
/** How far it strays from where it lives. */
const RANGE = 11;
/** How far ahead a fleeing one looks, and how near to rock it goes. */
const LOOKS = [1.6, 3.4, 5.5] as const;
const ROOM = 0.7;
const TURNS = 16;

/** How high a flying animal keeps over the water, and how high it goes from a friend near the surface below it: no leap gets there. */
export const ABOVE = 3.2;
const HIGH = 8;
const LEAPERS = { deep: 2, wide: 8 } as const;
const GLIDE = 3.4;
/** It sees small fish this far to each side, when they are this near to the surface. */
const SPIES = 11;
export const SHALLOW = 3.2;
const DIVE = 13;
const CLIMB = 6;
export const MEAL_TIME = 3.4;
/** Seconds after a dive before it is hungry again. */
const FULL_FOR = 2.5;
/** Somebody before it, this near and not deep down, and it is gone. */
const WARY = 7;
const DEEP = 4.5;

/** How wide the mouth of a snap flower is, for a fish and for a careless friend. */
const MOUTH = { thorn: 1.7, friend: 1.15 } as const;
/** It holds a fish for so many seconds. Then the fish wriggles free. */
export const HOLDS = 14;
const RESTS = 5;

interface Loose { x: number; y: number; vx: number; vy: number; dir: number; mood: QuarryMood; readonly share: number; readonly home: Spot; readonly bob: number; /** Seconds of the mood, or of what it waits for. */ left: number; fled: number; tired: number; rest: number; flower: number; aim: number }
/** A small fish that a flying animal may take. */
export interface Bait extends Spot { readonly i: number }
export interface Quarry {
  readonly view: QuarryView;
  /** How many still have to be caught. */
  readonly left: number;
  /** `bite`: a snap flower has shut on somebody. `caught`: who got it, and what it is worth when that is not a whole catch. `bait`: the small fish of the sea; `take` one away. */
  step(dt: number, time: number, mates: readonly Mate[], alone: boolean, tell: { bite(p: Mate): void; caught(p: Mate, at: Spot, worth?: number): void; take(i: number): void }, bait: readonly Bait[]): void;
}

export function makeQuarry(def: QuarryDef, field: Pick<Field, 'solid'>, surface: number, world: Pick<LevelDef['world'], 'left' | 'right'>): Quarry {
  const { kind, at, flowers = [] } = def;
  if (kind === 'shoal') return makeShoals(def, field, surface, world);
  if (kind === 'hider') return makeHiders(def, field);
  const size = QUARRY_SIZE[kind];
  const all = at.map(([x, y], i): Loose => ({ x, y: kind === 'bird' ? surface + ABOVE : y, vx: 0, vy: 0, dir: i % 2 ? -1 : 1, mood: 'calm', share: 1, home: { x, y }, bob: i * 2.1, left: 0, fled: 0, tired: 0, rest: 0, flower: -1, aim: -1 }));
  const traps = flowers.map(([x, y]) => ({ x, y, mood: 'open' as FlowerMood, left: 0 }));
  const gap = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
  const ease = (f: Loose, x: number, y: number, k: number): void => {
    f.vx += (x - f.vx) * Math.min(1, k);
    f.vy += (y - f.vy) * Math.min(1, k);
    if (Math.abs(f.vx) > 0.3) f.dir = Math.sign(f.vx);
  };
  /** The best way out: away from everybody, never into rock, and rather on as before than back. */
  function wayOut(f: Loose, near: readonly Spot[]): Point {
    let best = -Infinity;
    let way: Point = [f.dir, 0];
    const speed = Math.hypot(f.vx, f.vy) || 1;
    for (let i = 0; i < TURNS; i++) {
      const [x, y] = [Math.cos((i * 2 * Math.PI) / TURNS), Math.sin((i * 2 * Math.PI) / TURNS)];
      let good = (x * f.vx + y * f.vy) / speed;
      for (const d of LOOKS) {
        const to = { x: f.x + x * d, y: f.y + y * d };
        if (field.solid(to.x, to.y) < ROOM || to.y > surface - 1 || to.x < world.left + 3 || to.x > world.right - 3) good -= 14 / d;
        const clear = Math.min(...near.map((p) => gap(to, p)));
        good += clear * 0.8 - Math.max(0, BERTH - clear) * 5 - Math.max(0, world.left + ENDS - to.x, to.x - world.right + ENDS) * 0.5 - Math.max(0, to.y - surface + LID) * 0.5;
      }
      if (good > best) [best, way] = [good, [x, y]];
    }
    return way;
  }
  const torn = (f: Loose, near: readonly Spot[]): boolean => near.some((p, i) => near.slice(i + 1).some((q) => {
    if (gap(p, f) > CLOSE || gap(q, f) > CLOSE) return false;
    const turn = Math.abs(Math.atan2(p.y - f.y, p.x - f.x) - Math.atan2(q.y - f.y, q.x - f.x));
    return Math.min(turn, 2 * Math.PI - turn) > OPPOSITE;
  }));
  function swim(f: Loose, dt: number, time: number, near: readonly Spot[], alone: boolean): void {
    f.left = Math.max(0, f.left - dt);
    f.tired = Math.max(0, f.tired - dt);
    if (kind === 'dart' && torn(f, near)) [f.mood, f.left] = ['torn', TORN.lasts];
    else if (f.left <= 0) f.mood = near.length ? 'flees' : 'calm';
    if (f.mood === 'calm') {
      f.fled = Math.max(0, f.fled - dt * RECOVERS);
      if (Math.abs(f.x - f.home.x) > RANGE) f.dir = Math.sign(f.home.x - f.x);
      if (field.solid(f.x + f.dir * 2.5, f.y) < ROOM) f.dir *= -1;
      const sway = Math.sin(time * 0.7 + f.bob) * 0.6;
      const stroll = f.dir * STROLL * (kind === 'dart' ? 1 : 0.5);
      f.vx += (stroll - f.vx) * Math.min(1, dt * 2);
      f.vy += (Math.max(-1.5, Math.min(1.5, f.home.y - f.y)) + sway - f.vy) * Math.min(1, dt * 2);
    } else {
      const from = near.length ? near : [{ x: f.x - f.dir, y: f.y }];
      const [x, y] = wayOut(f, from);
      f.fled = alone ? f.fled + dt : 0;
      if (f.fled > TIRES.after) [f.fled, f.tired] = [0, TIRES.for];
      const speed = f.mood === 'torn' ? TORN.speed : kind === 'thorn' ? WADDLE : f.tired > 0 ? TIRES.speed : near.some((p) => gap(p, f) < BOLT.near) ? BOLT.speed : FAST;
      ease(f, x * speed, y * speed, dt * 7);
    }
    f.x += f.vx * dt;
    f.y = Math.min(surface - 0.8 - size, f.y + f.vy * dt);
    pushOut(field.solid, f, 0, 0, size * 0.8);
  }
  function fly(f: Loose, dt: number, time: number, mates: readonly Mate[], bait: readonly Bait[], take: (i: number) => void): void {
    f.rest = Math.max(0, f.rest - dt);
    const up = surface + (mates.some((p) => p.y > surface - LEAPERS.deep && Math.abs(p.x - f.x) < LEAPERS.wide) ? HIGH : ABOVE);
    const scared = (f.mood === 'dives' || f.mood === 'sits') && mates.some((p) => (p.x - f.x) * f.dir > 0.3 && gap(p, f) < WARY && p.y > surface - DEEP);
    const leave = (): void => void ([f.mood, f.rest] = ['calm', FULL_FOR]);
    if (scared) leave();
    if (f.mood === 'sits') {
      ease(f, f.dir * 0.3, (surface + 0.15 + Math.sin(time * 2) * 0.1 - f.y) * 4, dt * 8);
      if ((f.left -= dt) <= 0) leave();
    } else if (f.mood === 'dives') {
      const to = bait.find((b) => b.i === f.aim);
      if (!to || to.y < surface - SHALLOW - 1) leave();
      else {
        const d = gap(to, f) || 1;
        ease(f, ((to.x - f.x) / d) * DIVE, ((to.y - f.y) / d) * DIVE, dt * 9);
        if (d < 0.9) {
          take(to.i);
          [f.mood, f.left] = ['sits', MEAL_TIME];
        }
      }
    } else {
      const low = f.y < surface + ABOVE - 1;
      if (Math.abs(f.x - f.home.x) > RANGE) f.dir = Math.sign(f.home.x - f.x);
      f.vx += (f.dir * (low ? GLIDE * 2 : GLIDE) - f.vx) * Math.min(1, dt * 3);
      f.vy += (Math.max(-CLIMB, Math.min(CLIMB, (up + Math.sin(time * 0.9 + f.bob) * 0.4 - f.y) * 2)) - f.vy) * Math.min(1, dt * 4);
      const meal = f.rest > 0 || low ? undefined : bait.filter((b) => b.y > surface - SHALLOW && Math.abs(b.x - f.x) < SPIES && !all.some((o) => o !== f && o.mood === 'dives' && o.aim === b.i)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
      if (meal) [f.mood, f.aim] = ['dives', meal.i];
    }
    f.x += f.vx * dt;
    f.y = Math.max(surface - SHALLOW, f.y + f.vy * dt);
  }
  /** In a flower it hangs still, until somebody eats it or it gets away. */
  function hang(f: Loose): void {
    const trap = traps[f.flower]!;
    Object.assign(f, { x: trap.x, y: trap.y, vx: 0, vy: 0 });
    if (trap.mood === 'fish') return;
    Object.assign(f, { mood: 'flees', left: 0.6, flower: -1, y: trap.y + MOUTH.thorn + 0.6, vy: WADDLE });
  }
  function snap(dt: number, mates: readonly Mate[], bite: (p: Mate) => void): void {
    traps.forEach((trap, i) => {
      if (trap.mood !== 'open') {
        if ((trap.left -= dt) > 0) return;
        // First it lets go of what it has, then it is hungry again.
        [trap.mood, trap.left] = trap.mood === 'fish' ? ['shut', RESTS] : ['open', 0];
        return;
      }
      const fish = all.find((f) => f.mood !== 'caught' && f.mood !== 'held' && gap(f, trap) < MOUTH.thorn);
      if (fish) {
        Object.assign(fish, { mood: 'held', flower: i });
        return void ([trap.mood, trap.left] = ['fish', HOLDS]);
      }
      const friend = mates.find((p) => p.rest <= 0 && gap(p, trap) < MOUTH.friend);
      if (!friend) return;
      [trap.mood, trap.left] = ['shut', RESTS];
      bite(friend);
    });
  }
  const canTake = (p: Mate, f: Loose): boolean => {
    if (kind === 'thorn' && f.mood !== 'held') return false;
    // Wide awake it slips past any mouth.
    if (kind === 'dart' && f.mood !== 'torn' && f.tired <= 0) return false;
    const own = partySize(p.points);
    const lips = lipsOf(p, p.dir, lean(p), own);
    const reach = (f.mood === 'held' ? MOUTH.thorn : size * 0.9) + own * 0.35 + 0.2;
    return Math.min(gap(lips, f), gap(p, f)) < reach;
  };
  return {
    get view() {
      return { all, flowers: traps.map((o) => o.mood) };
    },
    get left() {
      return all.filter((f) => f.mood !== 'caught').length;
    },
    step(dt, time, mates, alone, { bite, caught, take }, bait) {
      if (kind === 'thorn') snap(dt, mates, bite);
      for (const f of all) {
        if (f.mood === 'caught') continue;
        if (f.mood === 'held') hang(f);
        else if (kind === 'bird') fly(f, dt, time, mates, bait, take);
        else swim(f, dt, time, mates.filter((p) => gap(p, f) < (kind === 'dart' ? SEES : MINDS) && clearLine(field.solid, p, f)), alone);
        const by = mates.find((p) => canTake(p, f));
        if (!by) continue;
        if (f.flower >= 0) Object.assign(traps[f.flower]!, { mood: 'shut', left: RESTS });
        Object.assign(f, { mood: 'caught', vx: 0, vy: 0 });
        caught(by, f);
      }
    },
  };
}
