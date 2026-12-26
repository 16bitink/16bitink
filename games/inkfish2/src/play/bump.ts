/** Flying animals too big to eat are solid: you bounce off, and they sway. */
import type * as THREE from 'three';
import { sound } from '../audio/sound';
import { apart } from '../logic/bodies';
import { bounced, flierBody, type Solid, type Sway } from '../logic/bump';
import { bodyRadius } from '../logic/growth';
import { bodyFor } from './apart';
import { unstick, type World } from './world';

/** How hard your speed rocks it. */
const ROCK = 0.35;
const MOST = 3.5;
/** Slower than this is a touch, not a knock. */
const SOFT = 2;
/** You lie on ice: it rises over you, or it would press you through. */
const RISE = 2;

interface Flier { readonly root: THREE.Object3D; readonly dir: number; readonly tilt: number; readonly wide: number; readonly solid: Solid; readonly vx: number; readonly vy: number; readonly sway: Sway }

/** Moves you out of it. How it sways after that, or nothing when you did not touch. */
export function bump(w: World, f: Flier): Sway | undefined {
  const { you } = w;
  const by = apart(bodyFor(you), flierBody(f.root.position, f.dir, f.tilt, f.wide, f.solid));
  if (!by) return undefined;
  if (w.iced) return { y: f.sway.y, v: Math.max(f.sway.v, RISE) };
  const p = you.root.position;
  const { x, y } = p;
  p.x += by.x;
  p.y += by.y;
  unstick(w, p, 0, 0, bodyRadius(you.size));
  // With rock behind you, you slip past: nobody is held between the two.
  if ((p.x - x) * by.x + (p.y - y) * by.y < (by.x ** 2 + by.y ** 2) * 0.5) {
    p.set(x, y, 0);
    return f.sway;
  }
  const before = { x: you.v.x, y: you.v.y };
  const after = bounced(before, by, { x: f.vx, y: f.vy }, f.dir);
  you.v.set(after.x, after.y);
  const hit = Math.hypot(after.x - before.x, after.y - before.y);
  if (hit < SOFT) return f.sway;
  sound.play('knock', { pitch: 0.8, gain: 0.6 });
  w.kick = Math.max(w.kick, 0.05);
  return { y: f.sway.y, v: Math.max(-MOST, Math.min(MOST, f.sway.v + (before.y - after.y) * ROCK)) };
}
