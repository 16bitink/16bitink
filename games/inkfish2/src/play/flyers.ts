/** Gentle animals gliding over the water, another kind in every chapter. Only a leap reaches them, and they are worth more than a fish. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import type { Lamp } from '../engine/glow';
import type { Place } from '../engine/place';
import { settle, solidOf, STILL, type Sway } from '../logic/bump';
import { flyerSize, nearestOpen } from '../logic/flyer';
import { canEat } from '../logic/growth';
import { bump } from './bump';
import { FLIER_BODIES } from './flierBodies';
import { gain, worth } from './food';
import { makeWings, type Wings } from './wings';
import { inSight, setLamp, type World } from './world';

const FEWEST = 3;
/** One for this much water, so a wide sea is not an empty sky. */
const APART = 25;
const WORTH = 3;
/** In the open sea it is worth this much for size 1. */
const MEAL_IN_AIR = 14;
const LOW = 1.5;
const HIGH = 3.6;
/** Where bubble springs throw you higher, they fly higher too. */
const HIGH_OVER_SPRINGS = 6.6;
const AWAY = 9;
/** Out of your sight: here one may change its size. */
const UNSEEN = 24;
/** Seconds before it may say again that one is too big. */
const QUIET = 4;

interface Flyer extends Wings { readonly i: number; readonly lamp: Lamp; readonly above: number; size: number; x: number; y: number; dir: number; readonly speed: number; away: number; sway: Sway }

/** The open sea: which stretch of water they fly over, with whose look, and how big number `i` is there. Those sizes never follow yours. */
export interface Flock { readonly place: Place; readonly left: number; readonly right: number; sizeAt(i: number, x: number): number }

export function makeFlyers(w: World, flock?: Flock): (dt: number, t: number) => void {
  const { level, you } = w;
  const place = flock?.place ?? w.place;
  const { left, right } = flock ?? level.world;
  const look = place.biome.flyer;
  const solid = solidOf(FLIER_BODIES[look.picture]);
  const clear = (x: number, y: number): boolean => place.field.solid(x, y) > 1.2;
  const sized = (i: number, x: number): number => flock?.sizeAt(i, x) ?? flyerSize(i, w.step, level.full);
  const light = (f: Flyer, on: boolean): void => setLamp(f.lamp, on ? 0.8 + f.size : 0, on ? 0.7 + f.size : 0);
  const high = level.springs ? HIGH_OVER_SPRINGS : HIGH;
  const count = Math.max(FEWEST, Math.round((right - left) / APART));
  const flyers = Array.from({ length: count }, (_, i): Flyer => {
    const above = LOW + ((high - LOW) * i) / (count - 1);
    const y = level.surface + above;
    const x = nearestOpen(left + 5 + ((right - left - 10) * (i + 0.5)) / count, left + 4, right - 4, (at) => clear(at - 2.5, y) && clear(at, y) && clear(at + 2.5, y));
    const f: Flyer = { ...makeWings(place.group, look.picture, look.bank), i, size: sized(i, x), lamp: place.lamp(x, y, 0.3, look.color, 0, 0, { shine: 0.5, behind: 1 }), above, x, y, dir: i % 2 ? 1 : -1, speed: 1.6 + i * 0.35, away: 0, sway: STILL };
    f.root.userData.solid = solid;
    light(f, true);
    return f;
  });
  w.meals = () => flyers.filter((f) => f.root.visible && canEat(f.size, you.size, w.own));
  /** Said twice at most: another message may have hidden the first. */
  let told = 0;
  let quiet = 0;

  function caught(f: Flyer): void {
    f.away = AWAY;
    f.root.visible = false;
    light(f, false);
    place.burst(f.x, f.y, look.color, 60, 6, 1.2);
    you.chomp = you.flash = 1;
    you.gape.value *= 0.3;
    you.shut = 0.13;
    sound.play('chomp', { pitch: 1.15 });
    w.hold = 0.07;
    w.kick = Math.max(w.kick, 0.1);
    w.say(`You caught a ${look.name}!`);
    w.rays++;
    gain(w, (flock ? worth(f.size, MEAL_IN_AIR) * (w.feast ?? 1) : WORTH) * (1 + w.own.ray * 0.6));
    w.met?.(`flyer-${place.biome.name}`);
  }

  /** True while it is gone. */
  function waiting(f: Flyer, dt: number): boolean {
    if (f.root.visible) return false;
    f.away -= dt;
    if (f.away > 0 || inSight(w, f.x, f.y, f.size * look.wide)) return true;
    f.size = sized(f.i, f.x);
    f.root.visible = true;
    light(f, true);
    return false;
  }

  function glide(f: Flyer, dt: number, t: number): void {
    if (!clear(f.x + f.dir * 2.5, f.y) || f.x + f.dir * 4 < left || f.x + f.dir * 4 > right) f.dir *= -1;
    f.x += f.dir * f.speed * dt;
    f.y = level.surface + f.above + Math.sin(t * 0.9 + f.above * 3) * 0.35 + f.sway.y;
    f.sway = settle(f.sway, dt);
    f.beat((dt * 6.5) / (0.6 + f.size * 0.6));
    const wide = f.size * look.wide;
    f.root.position.set(f.x, f.y, 0);
    f.root.scale.set(wide * f.dir, wide, wide);
    f.lamp.p.set(f.x, f.y, 0.3);
  }

  return (dt, t) => {
    const p = you.root.position;
    quiet -= dt;
    for (const f of flyers) {
      if (waiting(f, dt)) continue;
      const size = flock ? f.size : sized(f.i, f.x);
      if (size !== f.size && Math.abs(f.x - p.x) > UNSEEN) {
        f.size = size;
        light(f, true);
      }
      glide(f, dt, t);
      const meal = canEat(f.size, you.size, w.own);
      f.dread.value += ((meal ? 0 : 1) - f.dread.value) * Math.min(1, dt * 6);
      f.root.userData.flyer = meal ? 'meal' : 'big';
      if (w.air <= 0) continue;
      if (meal) {
        const gap = Math.min(Math.hypot(f.x - w.lips.x, f.y - w.lips.y), Math.hypot(f.x - p.x, f.y - p.y));
        you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1, 3.5));
        if (gap < 0.65 + you.size * 0.8 + w.own.ray * 0.5) caught(f);
        continue;
      }
      const sway = bump(w, { root: f.root, dir: f.dir, tilt: 0, wide: f.size * look.wide, solid, vx: f.dir * f.speed, vy: 0, sway: f.sway });
      if (!sway) continue;
      f.sway = sway;
      if (told >= 2 || quiet > 0) continue;
      told++;
      quiet = QUIET;
      w.say(`This ${look.name} is too big for you. Catch a smaller one.`);
    }
  };
}
