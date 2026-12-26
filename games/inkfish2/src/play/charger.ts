import * as THREE from 'three';
import { sound } from '../audio/sound';
import type { Fish } from '../engine/fish';
import type { Place } from '../engine/place';
import { DEEPEST, SHALLOWEST } from '../logic/hailback';
import { bites, PATIENCE } from './giant';
import { bitten, keepOut, type World } from './world';

/** How a giant fights: it swims round you, glows, then charges in a straight line, and is dazed when it hits rock. */
export type ChargerMood = 'circle' | 'aim' | 'charge' | 'dazed';
const LASTS: Readonly<Record<ChargerMood, number>> = { circle: 2.4, aim: 1.2, charge: 1.7, dazed: 1.2 };
const SPEED = 17;
/** It stops following you a moment before it goes: that is your chance to move. */
const LOCKED = 0.35;
const APART = 13;

export interface Charger {
  readonly mood: ChargerMood;
  go(mood: ChargerMood, seconds?: number): void;
  step(w: World, dt: number, t: number, lose: () => void): void;
}
export interface Arena { readonly left: number; readonly right: number }

/** `passes` hears where its head is while it charges. */
export function makeCharger(place: Place, f: Fish, arena: Arena, passes: (w: World, head: number) => void = () => undefined): Charger {
  const line = new THREE.Vector2(1, 0);
  const q = f.root.position;
  let mood: ChargerMood = 'circle';
  let left = 0;
  const go = (next: ChargerMood, seconds = LASTS[next]): void => {
    mood = next;
    left = seconds;
    if (next === 'aim') sound.play('growl');
    if (next === 'charge') sound.play('charge');
  };
  const inside = (x: number): number => THREE.MathUtils.clamp(x, arena.left, arena.right);

  const circle = (w: World, dt: number, t: number): void => {
    const p = w.you.root.position;
    let side = Math.sign(q.x - p.x) || 1;
    // No room behind you on this side: it comes round to the other.
    if (Math.abs(inside(p.x + side * APART) - p.x) < APART * 0.6) side = -side;
    const tx = inside(p.x + side * APART);
    const ty = THREE.MathUtils.clamp(p.y + Math.sin(t * 0.9) * 2, DEEPEST, SHALLOWEST);
    f.v.set(THREE.MathUtils.clamp((tx - q.x) * 1.4, -11, 11), THREE.MathUtils.clamp((ty - q.y) * 1.2, -5, 5));
    f.dir = Math.sign(p.x - q.x) || f.dir;
    q.x += f.v.x * dt;
    q.y += f.v.y * dt;
    keepOut(w, f, true);
    if (left <= 0 && (Math.abs(tx - q.x) < 3 || left < -PATIENCE)) go('aim');
  };
  const aim = (w: World): void => {
    const p = w.you.root.position;
    f.v.set(0, 0);
    f.flash = 1;
    f.want = 0.8;
    // It is too heavy to charge steeply.
    if (left > LOCKED) line.set(p.x - q.x, THREE.MathUtils.clamp(p.y, DEEPEST, SHALLOWEST + 3) - q.y).normalize();
    f.dir = Math.sign(line.x) || f.dir;
    if (left <= 0) go('charge');
  };
  const charge = (w: World, dt: number, lose: () => void): void => {
    f.want = 1;
    f.v.copy(line).multiplyScalar(SPEED);
    q.x += f.v.x * dt;
    q.y += f.v.y * dt;
    const head = q.x + f.dir * f.size * 1.4;
    passes(w, head);
    if (bites(w, f, 0.8)) {
      bitten(w, f, lose);
      go('circle');
    } else if (place.field.solid(head, q.y) < 0.4 || q.x < arena.left - 1 || q.x > arena.right + 1) {
      w.kick = Math.max(w.kick, 0.25);
      sound.play('knock', { pitch: 0.6 });
      go('dazed');
    } else if (left <= 0) go('circle');
  };
  return {
    get mood() {
      return mood;
    },
    go,
    step(w, dt, t, lose) {
      left -= dt;
      if (mood === 'circle') circle(w, dt, t);
      else if (mood === 'aim') aim(w);
      else if (mood === 'charge') charge(w, dt, lose);
      else {
        f.v.set(0, 0);
        if (left <= 0) go('circle');
      }
    },
  };
}
