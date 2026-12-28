import * as THREE from 'three';
import { sound } from '../audio/sound';
import { mouthAt } from '../engine/fish';
import { bodyOf, reached } from '../logic/bodies';
import { BUSY, CHASE, CONTENT, FED, LEASH, MISSED, PATIENCE, quarryOf } from '../logic/foodChain';
import { noticed } from '../logic/growth';
import { stepStatue, type Statue } from '../logic/statue';
import { crunch, edible, placePrey, pullIn } from './food';
import { ceilingAt } from './ice';
import { bitten, crystalAt, inSight, keepOut, sees, setLamp, type Predator, type Prey, type World } from './world';

const RANGE = 7;
const SIGHT = 8;
/** Round a calm place, beside its own size: no hunter comes nearer, and none sees you there. */
const CALM = 9;
const calmAt = (w: World, x: number, y: number, size: number): THREE.Vector2 | undefined => w.calm?.find((c) => Math.hypot(c.x - x, c.y - y) < CALM + size);
export const haloOf = (size: number): number => 1.4 + size * 0.7;

/** Back from the dead after a while, except marked ones: those stay eaten. */
function waiting(w: World, f: Predator, dt: number): boolean {
  if (f.away <= 0) return false;
  if (f.marked) return true;
  // In the open sea it comes back only while its home is off the screen.
  f.away = inSight(w, f.home.x, f.home.y, f.size) ? Math.max(0.01, f.away - dt) : f.away - dt;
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

const MOUTHFUL = 0.7;
const at = (f: Prey): { readonly x: number; readonly y: number; readonly size: number; readonly fish: Prey } => ({ x: f.root.position.x, y: f.root.position.y, size: f.size, fish: f });
/** The open sea: a hungry hunter goes for a small fish. True while it does. */
function feeds(w: World, f: Predator, dt: number): boolean {
  const q = f.root.position;
  f.fed = (f.fed ?? Math.random() * FED) - dt;
  f.content = Math.max(0, (f.content ?? 0) - dt);
  if (!f.quarry) {
    if (f.fed > 0 || f.stun > 0) return false;
    f.quarry = quarryOf({ x: q.x, y: q.y, size: f.size }, w.shoal.filter((o) => o.caught === null && !o.treat).map(at))?.fish;
    f.chasing = PATIENCE;
    if (!f.quarry) f.fed = 1.5;
    return f.quarry !== undefined;
  }
  const prey = f.quarry;
  if (prey.taker === f) return true;
  const o = prey.root.position;
  f.chasing = (f.chasing ?? 0) - dt;
  if (!prey.root.visible || prey.caught !== null || f.stun > 0 || f.chasing <= 0 || Math.hypot(o.x - f.home.x, o.y - f.home.y) > LEASH || !sees(w, q, o)) {
    f.quarry = undefined;
    f.fed = MISSED;
    return false;
  }
  const m = mouthAt(f, new THREE.Vector3(), 0.95);
  const gap = Math.hypot(o.x - m.x, o.y - m.y);
  const d = Math.hypot(o.x - q.x, o.y - q.y) || 1;
  f.v.set(((o.x - q.x) / d) * CHASE, ((o.y - q.y) / d) * CHASE);
  if (Math.abs(o.x - q.x) > f.size * 0.8) f.dir = Math.sign(o.x - q.x);
  f.want = 1 - THREE.MathUtils.smoothstep(gap, 1, 3 + f.size);
  if (gap < f.size * MOUTHFUL + prey.size) {
    prey.caught = 0;
    prey.taker = f;
    prey.from.copy(o);
  }
  return true;
}
/** Draws a small fish into the mouth of the hunter that caught it. */
export function drawAway(w: World, prey: Prey, dt: number): void {
  const by = prey.taker!;
  if (by.away > 0 || by.caught !== null) {
    // Somebody ate the hunter first: its meal swims off.
    prey.taker = undefined;
    prey.caught = null;
    by.quarry = undefined;
    return;
  }
  if (!pullIn(by, prey, dt)) return;
  crunch(w, by, prey.color, false);
  by.quarry = undefined;
  by.fed = FED * (0.7 + Math.random() * 0.6);
  by.content = CONTENT;
  prey.taker = undefined;
  placePrey(w, prey);
}

/** Predators keep to their own waters, gape and lunge when you cross in front, and lose you behind rock. */
export function hunt(w: World, f: Predator, dt: number, t: number, lose: () => void): void {
  if (waiting(w, f, dt)) return;
  if (f.statue && !stirs(w, f, f.statue, dt)) return;
  const { you } = w;
  const q = f.root.position;
  const p = you.root.position;
  f.v.set(f.dir * f.speed, Math.sin(t * 0.6 + f.bob) * 0.35 + (f.home.y - q.y) * 0.25);
  const busy = w.sizesAt !== undefined && feeds(w, f, dt);
  f.fright = Math.max(0, (f.fright ?? 0) - dt);
  if (f.stun > 0) f.v.multiplyScalar(f.frozen > 0 ? 0 : 0.1);
  if (!busy && Math.abs(q.x - f.home.x) > RANGE && Math.sign(q.x - f.home.x) === f.dir) f.dir *= -1;
  const calm = calmAt(w, q.x, q.y, f.size);
  if (calm && f.stun <= 0) {
    f.dir = Math.sign(q.x - calm.x) || f.dir;
    f.v.x = f.dir * f.speed;
    f.quarry = undefined;
  }
  const m = mouthAt(f, new THREE.Vector3(), 0.95);
  const gap = Math.hypot(p.x - m.x, (p.y - m.y) * 1.5);
  const ahead = (p.x - m.x) * f.dir > -you.size;
  const sight = SIGHT * noticed(w.own) * (busy ? BUSY : 1);
  const bold = !calmAt(w, p.x, p.y, you.size) && f.fright <= 0 && (f.content ?? 0) <= 0 && w.steering && f.stun <= 0 && f.shut <= 0 && w.safe <= 0 && w.air <= 0 && !edible(w, f) && gap < sight && sees(w, q, p);
  const nose = q.x + f.dir * f.size * 2.1;
  if (bold && !ahead && gap < sight * 0.75) f.dir = Math.sign(p.x - q.x) || f.dir;
  // It turns before rock, unless it is after you: then the rock stops it.
  else if (!(bold && ahead) && (w.place.field.solid(nose, q.y) < 0.4 || crystalAt(w, nose, q.y, 0.4))) f.dir = Math.sign(f.home.x - q.x) || -f.dir;
  if (bold && ahead) {
    f.want = 1 - THREE.MathUtils.smoothstep(gap, 1.7 + you.size, 5 + you.size);
    f.v.x += f.dir * f.want * 2.9;
    f.v.y += Math.sign(p.y - m.y) * f.want * 1.5;
  }
  if (f.fright > 0) {
    // Off it goes, away from you.
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    f.dir = Math.sign(q.x - p.x) || f.dir;
    f.v.set(((q.x - p.x) / d) * CHASE, ((q.y - p.y) / d) * CHASE * 0.6);
  }
  q.x += f.v.x * dt;
  q.y = Math.min(ceilingAt(w, q.x, f.size * 0.6, 0.3 + f.size * 0.6), q.y + f.v.y * dt);
  keepOut(w, f);
  if (bold && reached(mouthAt(f, m, 0.95), bodyOf(p, you.dir, you.inner.rotation.z, you.shown), f.size)) bitten(w, f, lose);
}
