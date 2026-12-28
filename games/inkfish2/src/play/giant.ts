import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeFish, mouthAt, pose, type Fish, type Shape } from '../engine/fish';
import type { Place } from '../engine/place';
import { drills, snoutAt } from '../logic/bore';
import { SETTING_OUT, STANDS_BACK, steer } from '../logic/chase';
import { follow, laneThrough } from '../levels/lane';
import type { LevelDef, Point } from '../levels/types';
import { breakIce } from './ice';
import { smash } from './you';
import { bitten, isFull, keepOut, sees, type World } from './world';

/** The giant only ever swims past in the distance, unless the level is about it. */
export function makePasserBy(place: Place): (dt: number, t: number, cameraY: number) => void {
  const { left, right } = place.terrain.world;
  const { shape } = place.biome.giant;
  const f = makeFish(place.group, shape, shape, 6.5);
  f.base = 3.4;
  f.dir = -1;
  f.inner.children.forEach((m) => (m.castShadow = m.receiveShadow = false));
  // Low water keeps it low too.
  const depth = Math.min(-1, place.terrain.surface - 8);
  f.root.position.set(left + (right - left) * 0.62, depth, -19);
  return (dt, t, cameraY) => {
    const g = f.root.position;
    g.x += f.dir * 1.3 * dt;
    g.y = depth + Math.sin(t * 0.15) * 0.8 + Math.min(0, cameraY - depth + 1) * 0.8;
    f.v.set(f.dir * 1.3, 0);
    f.want = Math.max(0, Math.sin(t * 0.45)) ** 6 * 0.8;
    if (g.x < left - 6) f.dir = 1;
    if (g.x > right + 6) f.dir = -1;
    pose(f, dt);
  };
}

export interface Giant {
  readonly fish: Fish;
  readonly hits: number;
  step(w: World, dt: number, t: number, lose: () => void): void;
  /** Locked in ice right now. */
  readonly frozen?: boolean;
  /** An icicle came down at this spot. True when it hit. */
  strike?(w: World, x: number, y: number): boolean;
  /** How far its head is before its middle, for a long one. */
  readonly long?: number;
  /** Where to go now, for the map. */
  target?(): readonly Point[];
}

export function makeBeast(place: Place, size: number, x: number, y: number, shape: Shape = place.biome.giant.shape): Fish {
  const f = makeFish(place.group, shape, shape, size);
  f.base = 3.2;
  f.root.position.set(x, y, 0);
  f.lamp = place.lamp(x, y, 1, '#ff5a1c', 3, 4.6, { shine: 0.35, behind: 3 });
  return f;
}
export const bites = (w: World, f: Fish, reach: number): boolean => {
  const m = mouthAt(f, new THREE.Vector3(), 0.9);
  const p = w.you.root.position;
  return w.safe <= 0 && w.air <= 0 && Math.hypot(p.x - m.x, p.y - m.y) < reach + w.you.size;
};

const CHASE_LEAD = 13;
const GROWL_EVERY = 7;
/** Its back never shows above the water. */
const UNDER_SKIN = 1.2;
/** It digs through roots and leaves a hole, but that takes it a while: your head start for the next leap. */
const BORING = 0.62;
const RUBBLE = '#c98f5a';
const RUBBLE_EVERY = 0.16;
/** You notice its digging from this far. */
const HEARD = 26;
/** The water the chaser needs on each side, and how near you must be before it leaves its way to snap at you. */
export const GIRTH = 1.55;
const SNAP = 8;
/** How far to each side of it the ice breaks. */
const RAMS = 2.5;
/** Follows you down the canyon, never faster than you can swim, never far behind. */
export function makeChaser(place: Place, level: LevelDef): Giant {
  const f = makeBeast(place, 2.7, level.start[0] - CHASE_LEAD, level.start[1]);
  const last = (level.crystals.find((c) => c.exit)?.x ?? Infinity) - place.biome.giant.stops;
  const { bores, rams } = place.biome.giant;
  const crumbs = rams ? '#bfefff' : RUBBLE;
  // One that cannot bore keeps to the open water of the canyon.
  const exit = level.crystals.find((c) => c.exit);
  const lane = bores || !exit ? [] : laneThrough(place.field.solid, { ...level.world, top: Math.min(level.world.top, level.surface - UNDER_SKIN) }, level.start, [exit.x - place.biome.giant.stops, exit.y], GIRTH);
  const way = lane.length ? follow(lane) : undefined;
  let wait = 5;
  let growl = 0;
  let rubble = 0;
  let inside = false;
  let run = SETTING_OUT;
  let lost = false;
  /** The bottom of the open way. Frozen shelves that rise out of it are walls to bore through. */
  const deepest = level.start[1] - 4;
  /** Nothing of it is ever inside rock: the rock goes, and the hole stays. */
  function dig(w: World, boring: boolean, dt: number): void {
    const seen = Math.abs(w.you.root.position.x - f.root.position.x) < HEARD;
    let hit = false;
    for (const d of drills(f.root.position, f.dir, f.inner.rotation.z, f.size)) if (place.dig(d.x, d.y, d.r)) hit = true;
    rubble -= dt;
    const m = mouthAt(f, new THREE.Vector3(), 0.9);
    if (hit && seen && rubble <= 0) {
      rubble = RUBBLE_EVERY;
      place.burst(m.x, m.y, crumbs, 16, 6, 1.2);
    }
    // It breaks in, and it breaks out on the other side.
    if (boring !== inside && seen) {
      place.burst(m.x, m.y, crumbs, 60, 9, 1.7);
      sound.play('shatter', { pitch: 0.6, gain: 0.7 });
      w.kick = Math.max(w.kick, 0.2);
    }
    inside = boring;
  }
  return {
    fish: f,
    hits: 0,
    step(w, dt, t, lose) {
      const q = f.root.position;
      const p = w.you.root.position;
      wait -= dt;
      const { field } = place;
      // In a side cave you are out of its sight: it backs off and waits where it came from, so the way out stays open.
      const hidden = p.x < last && field.buried(p.x, p.y) && (level.roof !== undefined || p.y < deepest);
      if (hidden && !lost && wait <= 0) w.say('It lost you! It waits behind you now.', 3.5);
      lost = hidden;
      const goal = hidden ? { x: Math.max(level.world.left + 7, p.x - STANDS_BACK), y: level.start[1] } : p;
      const dx = goal.x - q.x;
      const far = Math.abs(dx);
      const boring = bores === true && place.field.solid(...snoutAt(q, f.dir, f.inner.rotation.z, f.size)) < 0;
      const rests = wait > 0 || f.shut > 0 || f.stun > 0;
      const pace = (rests ? 0.3 : hidden ? Math.min(5, far) : far > 19 ? 6.2 : 3.7) * (boring ? BORING : 1);
      // You are over or under its body, where it cannot bite: it moves off, so you are never held against the rock.
      const beside = !bores && far < f.size * 1.5 && Math.abs(p.y - q.y) < f.size * 1.2;
      if (way && (hidden || !(far < SNAP && sees(w, q, p)))) {
        const [x, y] = way.next(q, goal);
        const d = Math.hypot(x - q.x, y - q.y);
        run = steer(run, dt, dx, pace);
        f.v.set((x - q.x) / (d || 1), (y - q.y) / (d || 1)).multiplyScalar(Math.min(Math.abs(run.vx), d * 4));
      } else {
        run = steer(run, dt, dx, pace);
        // A digger keeps to the open way. It never comes down through the seabed after you.
        const up = Math.max(goal.y, bores ? Math.min(field.bed(q.x), deepest) + f.size * 0.8 : -Infinity);
        const rise = THREE.MathUtils.clamp((up - q.y) * 0.7, -2.2, 2.2) * (pace > 1 ? Math.min(1, Math.abs(run.vx) / 2) : 0.1); // no diving while it brakes, or its nose goes into the seabed
        f.v.set(run.vx, f.v.y + (rise - f.v.y) * Math.min(1, dt * 3));
      }
      f.dir = run.dir;
      f.facing = run.facing;
      if (beside) f.v.y = -Math.sign(p.y - q.y) * 1.6;
      q.x = Math.min(last, q.x + f.v.x * dt);
      q.y = Math.min(w.level.surface - UNDER_SKIN, q.y + f.v.y * dt);
      if (!bores) keepOut(w, f, true);
      else dig(w, boring, dt);
      // The ice comes down behind you, never on the way ahead.
      if (rams) breakIce(w, Math.min(q.x + 1, p.x - 5), RAMS);
      if ((growl -= dt) <= 0 && far < 16) {
        growl = GROWL_EVERY;
        sound.play('growl');
      }
      f.want = boring ? 0.5 + Math.sin(t * 16) * 0.5 : pace > 1 ? 1 - THREE.MathUtils.smoothstep(far, 7, 15) + Math.sin(t * 3) * 0.05 : 0;
      if (!rests && run.turning <= 0 && !hidden && bites(w, f, 1.1)) {
        bitten(w, f, lose);
        w.you.v.x = 15;
        f.shut = 2.4;
      }
      pose(f, dt);
    },
  };
}

type Mood = 'away' | 'circle' | 'aim' | 'charge' | 'dazed' | 'gone';
const TIMES: Readonly<Record<Mood, number>> = { away: 0, circle: 2.6, aim: 1.15, charge: 1.5, dazed: 3, gone: 6 };
const CHARGE_SPEED = 18;
/** With rock between it and its place, it charges from where it is after this many seconds. */
export const PATIENCE = 2.5;
/** It never leaves the water: the air is yours. */
const UNDER = 2;

/** The water a giant of the open sea keeps to: where its middle may go. */
export interface Arena { readonly left: number; readonly right: number; readonly low: number; readonly high: number }
/** Circles, glows, then charges in a straight line. Only a crystal hurts it. In the open sea it keeps to its `arena`. */
export function makeBoss(place: Place, arena?: Arena): Giant {
  const f = makeBeast(place, 2.7, arena?.right ?? 60, -5);
  const { low, high } = arena ?? { low: -11, high: 3 };
  const line = new THREE.Vector2(1, 0);
  let mood: Mood = 'away';
  let left = 0;
  let hits = 0;
  const go = (next: Mood, seconds = TIMES[next]): void => {
    mood = next;
    if (next === 'aim') sound.play('growl');
    if (next === 'charge') sound.play('charge');
    left = seconds;
  };
  const circle = (w: World, dt: number, t: number): void => {
    const p = w.you.root.position;
    const q = f.root.position;
    let side = Math.sign(q.x - p.x) || 1;
    if (arena && (p.x + side * 8 < arena.left || p.x + side * 8 > arena.right)) side = -side;
    const room = w.level.world.right - 6;
    const tx = THREE.MathUtils.clamp(p.x + side * 13, arena?.left ?? -room, arena?.right ?? room);
    const ty = THREE.MathUtils.clamp(p.y + Math.sin(t * 0.9) * 4, low, high);
    f.v.set(THREE.MathUtils.clamp((tx - q.x) * 1.4, -11, 11), THREE.MathUtils.clamp((ty - q.y) * 1.2, -6, 6));
    f.dir = Math.sign(p.x - q.x) || f.dir;
    q.x += f.v.x * dt;
    q.y += f.v.y * dt;
    keepOut(w, f, true);
    if (left <= 0 && (Math.abs(tx - q.x) < 3 || left < -PATIENCE)) go('aim');
  };
  const aim = (w: World): void => {
    const p = w.you.root.position;
    const q = f.root.position;
    f.v.set(0, 0);
    f.flash = 1;
    f.want = 0.8;
    // It stops following you a moment before it goes: that is your chance to move.
    if (left > 0.35) line.set(p.x - q.x, p.y - q.y).normalize();
    f.dir = Math.sign(line.x) || f.dir;
    if (left <= 0) go('charge');
  };
  const charge = (w: World, dt: number, lose: () => void): void => {
    const q = f.root.position;
    f.want = 1;
    f.v.copy(line).multiplyScalar(CHARGE_SPEED);
    q.x += f.v.x * dt;
    q.y = Math.min(w.level.surface - UNDER, q.y + f.v.y * dt);
    const m = mouthAt(f, new THREE.Vector3(), 0.8);
    const c = w.doors.find((d) => !d.broken && Math.hypot(d.x - m.x, d.y - m.y) < d.r + 1.7);
    if (c) {
      smash(w, c);
      hits++;
      w.kick = 0.45;
      f.stun = TIMES.dazed;
      w.say(hits === 1 ? 'It hit the crystal! Again!' : 'Direct hit!');
      go('dazed');
    } else if (bites(w, f, 0.9)) {
      bitten(w, f, lose);
      go('circle');
    } else if (w.place.field.solid(m.x, m.y) < 0.1) {
      w.kick = 0.25;
      f.stun = 1;
      go('dazed', 1);
    } else if (left <= 0) go('circle');
  };
  return {
    fish: f,
    get hits() {
      return hits;
    },
    step(w, dt, t, lose) {
      left -= dt;
      const goal = w.level.goal;
      if (goal.kind === 'giant' && hits >= goal.hits && mood !== 'gone') go('gone');
      if (mood === 'away' && isFull(w) && !w.pending) {
        const middle = arena ? (arena.left + arena.right) / 2 : 0;
        const side = w.you.root.position.x > middle ? -1 : 1;
        f.root.position.set(arena ? (side < 0 ? arena.left : arena.right) : side * 38, arena ? high : -3, 0);
        w.say('Here it comes! Put a crystal between you and it.', 5);
        go('circle', 3.5);
      }
      f.root.visible = mood !== 'away';
      if (mood === 'circle') circle(w, dt, t);
      else if (mood === 'aim') aim(w);
      else if (mood === 'charge') charge(w, dt, lose);
      else if (mood === 'dazed') {
        f.v.set(0, -0.4);
        f.root.position.y -= 0.3 * dt;
        keepOut(w, f, true);
        if (left <= 0) go('circle');
      } else if (mood === 'gone') {
        f.dir = Math.sign(f.root.position.x) || 1;
        f.v.set(f.dir * 9, 1);
        f.root.position.x += f.v.x * dt;
      }
      pose(f, dt);
    },
  };
}
