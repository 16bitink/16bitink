import * as THREE from 'three';
import { sound } from '../audio/sound';
import { mouthAt } from '../engine/fish';
import { bodyOf, reached } from '../logic/bodies';
import { noticed } from '../logic/growth';
import { stepStatue, type Statue } from '../logic/statue';
import { edible } from './food';
import { ceilingAt } from './ice';
import { bitten, crystalAt, keepOut, sees, setLamp, type Predator, type World } from './world';

const RANGE = 7;
const SIGHT = 8;
export const haloOf = (size: number): number => 1.4 + size * 0.7;

/** Back from the dead after a while, except marked ones: those stay eaten. */
function waiting(f: Predator, dt: number): boolean {
  if (f.away <= 0) return false;
  if (f.marked) return true;
  f.away -= dt;
  if (f.away <= 0) {
    f.root.visible = true;
    f.shown = 0.01;
    if (f.lamp) setLamp(f.lamp, 1.9, haloOf(f.size));
  }
  return true;
}

const STONE_GLOW = 0.12;
/** A stone hunter sleeps, warns, or wakes. True while it swims like any other. */
function stirs(w: World, f: Predator, was: Statue, dt: number): boolean {
  const q = f.root.position;
  const p = w.you.root.position;
  const gap = Math.hypot(p.x - q.x, p.y - q.y) - f.size;
  const home = Math.hypot(q.x - f.home.x, q.y - f.home.y) < 1.2;
  const now = f.stun > 0 ? was : stepStatue(was, dt, { gap, home, own: w.own, seen: w.steering && w.air <= 0 && !edible(w, f) && sees(w, q, p) });
  f.statue = now;
  const wakes = now.mood === 'rouse' && was.mood === 'asleep';
  if (wakes) {
    sound.play('growl', { pitch: 1.3, gain: 0.6 });
    w.place.burst(q.x, q.y, '#8f8678', 40, 4, 1.2);
  }
  f.awake ??= f.base;
  const awake = f.awake;
  f.base += ((now.mood === 'asleep' ? awake * STONE_GLOW : awake) - f.base) * Math.min(1, dt * 5);
  if (f.lamp) setLamp(f.lamp, now.mood === 'asleep' ? 0.25 : 1.9, haloOf(f.size) * (now.mood === 'asleep' ? 0.5 : 1));
  if (now.mood === 'awake') return true;
  if (now.mood === 'rouse') {
    f.flash = 1;
    f.dir = Math.sign(p.x - q.x) || f.dir;
  }
  f.v.set(0, 0);
  // Stone does not wag its tail: only a trace of movement tells it from a real statue.
  f.swim.phase.value -= dt * 3.2;
  return false;
}

/** Predators keep to their own waters, gape and lunge when you cross in front, and lose you behind rock. */
export function hunt(w: World, f: Predator, dt: number, t: number, lose: () => void): void {
  if (waiting(f, dt)) return;
  if (f.statue && !stirs(w, f, f.statue, dt)) return;
  const { you } = w;
  const q = f.root.position;
  const p = you.root.position;
  f.v.set(f.dir * f.speed, Math.sin(t * 0.6 + f.bob) * 0.35 + (f.home.y - q.y) * 0.25);
  if (f.stun > 0) f.v.multiplyScalar(f.frozen > 0 ? 0 : 0.1);
  if (Math.abs(q.x - f.home.x) > RANGE && Math.sign(q.x - f.home.x) === f.dir) f.dir *= -1;
  const m = mouthAt(f, new THREE.Vector3(), 0.95);
  const gap = Math.hypot(p.x - m.x, (p.y - m.y) * 1.5);
  const ahead = (p.x - m.x) * f.dir > -you.size;
  const sight = SIGHT * noticed(w.own);
  const bold = w.steering && f.stun <= 0 && f.shut <= 0 && w.safe <= 0 && w.air <= 0 && !edible(w, f) && gap < sight && sees(w, q, p);
  const nose = q.x + f.dir * f.size * 2.1;
  if (bold && !ahead && gap < sight * 0.75) f.dir = Math.sign(p.x - q.x) || f.dir;
  // It turns before rock, unless it is after you: then the rock stops it.
  else if (!(bold && ahead) && (w.place.field.solid(nose, q.y) < 0.4 || crystalAt(w, nose, q.y, 0.4))) f.dir = Math.sign(f.home.x - q.x) || -f.dir;
  if (bold && ahead) {
    f.want = 1 - THREE.MathUtils.smoothstep(gap, 1.7 + you.size, 5 + you.size);
    f.v.x += f.dir * f.want * 2.9;
    f.v.y += Math.sign(p.y - m.y) * f.want * 1.5;
  }
  q.x += f.v.x * dt;
  q.y = Math.min(ceilingAt(w, q.x, f.size * 0.6, 0.3 + f.size * 0.6), q.y + f.v.y * dt);
  keepOut(w, f);
  if (bold && reached(mouthAt(f, m, 0.95), bodyOf(p, you.dir, you.inner.rotation.z, you.shown), f.size)) bitten(w, f, lose);
}
