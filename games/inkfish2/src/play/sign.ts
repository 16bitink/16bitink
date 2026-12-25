/** Shows what you can eat: a fish that is too big for you has a red edge, and lights up in its own colour the moment you outgrow it. */
import * as THREE from 'three';
import type { Fish } from '../engine/fish';
import { edible } from './food';
import type { World } from './world';

const RED = new THREE.Color('#ff2436');
/** Farther away than this nobody sees it light up. */
const SEEN = 16;
const own = new THREE.Color();

/** Call it before `pose`. */
export function sign(w: World, f: Fish, dt: number): void {
  const before = f.dread.value;
  const to = f.caught !== null || edible(w, f) ? 0 : 1;
  f.dread.value += (to - before) * Math.min(1, dt * 6);
  if (before > 0.5 && f.dread.value <= 0.5 && f.caught === null) {
    f.flash = 1;
    const q = f.root.position;
    if (f.root.visible && q.distanceTo(w.you.root.position) < SEEN) w.place.burst(q.x, q.y, f.color, 14, 2.4, 0.8);
  }
  f.lamp?.color.copy(own.set(f.color)).lerp(RED, f.dread.value * 0.85);
}
