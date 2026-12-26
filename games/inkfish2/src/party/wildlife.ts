/** The lantern crabs and flying animals of a shared sea. Runs on the host's device, so everybody meets the same ones. */
import { floorBelow, type Field } from '../levels/field';
import { crabAt, pinchReach, stepCrab, trackOf, type Crab, type Track } from '../logic/crab';
import { nearestOpen } from '../logic/flyer';
import { sizeOf } from '../logic/growth';
import type { PartyMap } from './maps';
import { isMeal } from './rules';

/** The middle of a crab above the seabed, for size 1. */
export const CRAB_MIDDLE = 0.8;
/** Seconds until an eaten one is back, and how far everybody must be from there. */
const CRAB_BACK = 25;
const FLYER_BACK = 12;
const UNSEEN = 15;
const REST = 1.7;
const SHOCKED = 4;

/** One animal for this much water. */
const APART = 24;
const LOW = 1.5;
const HIGH = 3.6;
/** Two of three are a meal for the smaller fishes; the rest you bump into until you have grown. */
const FLYER_STEPS = [1, 2, 1, 3, 2, 4] as const;
const SLIM = 0.92;
const flyerCount = (map: PartyMap): number => Math.max(4, Math.round((map.world.right - map.world.left) / APART));
/** Every screen knows the sizes, so they are never sent. */
export const flyerSizes = (map: PartyMap): readonly number[] => Array.from({ length: flyerCount(map) }, (_, i) => SLIM * sizeOf(FLYER_STEPS[i % FLYER_STEPS.length]!));

/** A player in the water that things can happen to. */
export interface Visitor { readonly id: number; readonly x: number; readonly y: number; readonly size: number }
export interface HostCrab { readonly size: number; x: number; y: number; mood: Crab['mood']; turn: number; away: boolean; stun: number; back: number; state: Crab; readonly track: Track; readonly home: { readonly x: number; readonly floor: number } }
export interface HostFlyer { readonly size: number; readonly above: number; readonly speed: number; x: number; y: number; vx: number; vy: number; dir: number; turn: number; away: boolean; back: number }
export interface Wildlife {
  readonly crabs: readonly HostCrab[];
  readonly flyers: readonly HostFlyer[];
  /** `near` is everybody, `open` only those a crab can see and pinch. `pinch` tells who was pinched. */
  step(dt: number, time: number, near: readonly { readonly x: number; readonly y: number }[], open: readonly Visitor[], pinch: (id: number, i: number) => void): void;
  eat(what: HostCrab | HostFlyer): void;
}

export function makeWildlife(map: PartyMap, field: Field): Wildlife {
  const { left, right } = map.world;
  const floorAt = (x: number, y: number): number => floorBelow(field, x, y);
  const crabs = (map.crabs ?? []).map(({ x, y, size }, i): HostCrab => ({
    size, x, y: floorAt(x, y), mood: 'walk', turn: 0, away: false, stun: 0, back: 0, home: { x, floor: floorAt(x, y) },
    state: crabAt(x, i % 2 ? 1 : -1, i * 2), track: trackOf(floorAt, field.solid, [x, y], size),
  }));
  const clear = (x: number, y: number): boolean => field.solid(x, y) > 1.2;
  const sizes = flyerSizes(map);
  const flyers = sizes.map((size, i): HostFlyer => {
    // Low and high ones side by side, so every stretch of sky has one that a small leap reaches.
    const above = LOW + ((HIGH - LOW) * ((i * 3) % sizes.length)) / (sizes.length - 1);
    const y = map.surface + above;
    const x = nearestOpen(left + 5 + ((right - left - 10) * (i + 0.5)) / sizes.length, left + 4, right - 4, (at) => clear(at - 2.5, y) && clear(at, y) && clear(at + 2.5, y));
    return { size, above, speed: 1.6 + (i % 4) * 0.35, x, y, vx: 0, vy: 0, dir: i % 2 ? 1 : -1, turn: 0, away: false, back: 0 };
  });

  /** True while it is gone. */
  function waiting(f: HostCrab | HostFlyer, dt: number, x: number, near: readonly { readonly x: number }[]): boolean {
    if (!f.away) return false;
    f.back -= dt;
    if (f.back > 0 || near.some((p) => Math.abs(p.x - x) < UNSEEN)) return true;
    f.away = false;
    return false;
  }
  function walk(c: HostCrab, i: number, dt: number, open: readonly Visitor[], pinch: (id: number, i: number) => void): void {
    c.stun = Math.max(0, c.stun - dt);
    if (c.stun > 0) return void (c.mood = 'hide');
    const gapTo = (p: Visitor): number => Math.hypot(p.x - c.x, p.y - c.y - CRAB_MIDDLE * c.size);
    const you = open.reduce<Visitor | undefined>((best, p) => (!best || gapTo(p) < gapTo(best) ? p : best), undefined);
    c.state = stepCrab(c.state, dt, you ? { youX: you.x, gap: gapTo(you), prey: isMeal(c.size, you.size), open: true, size: c.size, you: you.size } : { youX: c.x, gap: Infinity, prey: false, open: false, size: c.size, you: 0 }, c.track);
    c.x = c.state.x;
    c.y = floorAt(c.x, c.y + 0.8);
    c.mood = c.state.mood;
    if (c.mood !== 'pinch') return;
    const got = open.find((p) => !isMeal(c.size, p.size) && gapTo(p) < pinchReach(c.size, p.size));
    if (!got) return;
    c.state = { ...c.state, mood: 'rest', left: REST };
    pinch(got.id, i);
  }
  function glide(f: HostFlyer, dt: number, time: number): void {
    if (!clear(f.x + f.dir * 2.5, map.surface + f.above) || f.x + f.dir * 4 < left || f.x + f.dir * 4 > right) f.dir *= -1;
    f.vx = f.dir * f.speed;
    f.x += f.vx * dt;
    const a = time * 0.9 + f.above * 3;
    f.y = map.surface + f.above + Math.sin(a) * 0.35;
    f.vy = Math.cos(a) * 0.315;
  }
  return {
    crabs,
    flyers,
    step(dt, time, near, open, pinch) {
      crabs.forEach((c, i) => {
        const gone = c.away;
        if (waiting(c, dt, c.home.x, near)) return;
        if (gone) Object.assign(c, { state: crabAt(c.home.x), x: c.home.x, y: c.home.floor, stun: 0 });
        walk(c, i, dt, open, pinch);
      });
      for (const f of flyers) if (!waiting(f, dt, f.x, near)) glide(f, dt, time);
    },
    eat(what) {
      what.away = true;
      what.turn++;
      what.back = 'track' in what ? CRAB_BACK : FLYER_BACK;
    },
  };
}
export const shockCrab = (c: HostCrab): void => void (c.stun = SHOCKED);
