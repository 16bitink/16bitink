import * as THREE from 'three';
import { mouthAt } from '../engine/fish';
import { bodyOf, reached } from '../logic/bodies';
import { noticed } from '../logic/growth';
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

/** Predators keep to their own waters, gape and lunge when you cross in front, and lose you behind rock. */
export function hunt(w: World, f: Predator, dt: number, t: number, lose: () => void): void {
  if (waiting(f, dt)) return;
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
