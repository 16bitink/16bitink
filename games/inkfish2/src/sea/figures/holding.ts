/** How the four of the story hold and use what you brought them: the horn and the pipe at their lips, the seed on a shell, the hand on the clock. */
import * as THREE from 'three';
import type { Val } from '../../engine/sea';
import type { Missing } from '../tale';
import { makeFigure } from './figure';
import { toBody, type Spot } from './loft';
import { FIGURES } from './shapes';

interface Grip {
  readonly who: 'npc_shelly' | 'npc_moss' | 'npc_pebble' | 'npc_tock';
  /** Where it is held, on the photo of who holds it. */
  readonly at: Spot;
  /** Where it is held, on its own photo, and how it is turned to lie along the holder's nose. */
  readonly by: Spot;
  readonly turn: number;
  /** Against the holder's height. */
  readonly size: number;
  /** Radians up from level: at rest, and while it is used. */
  readonly rest: number;
  readonly used: number;
}
export const GRIPS: Readonly<Record<Missing['key'], Grip>> = {
  horn: { who: 'npc_shelly', at: [530, 190, 0], by: [98, 196, 0], turn: 0, size: 0.44, rest: -0.2, used: 0.4 },
  pipe: { who: 'npc_pebble', at: [540, 494, 0], by: [330, 346, 0], turn: Math.PI / 2, size: 0.62, rest: -0.75, used: 0.12 },
  seed: { who: 'npc_moss', at: [926, 62, 0], by: [925, 340, 0], turn: 0, size: 0.6, rest: 0, used: 0 },
  hand: { who: 'npc_tock', at: [952, 408, 0], by: [784, 616, 0], turn: -0.56, size: 0.3, rest: 0, used: 0 },
};
/** The dial leans to you, or its hand would only be seen from its edge. */
const LEANS = -0.85;
const BEFORE = 0.42;
const ABOVE = 0.1;
const TICK = Math.PI / 6;
const SPINS = 6;

export interface Holding {
  readonly root: THREE.Object3D;
  /** `use` from 0 to 1; `yaw` is how far its holder is turned. */
  step(dt: number, t: number, use: number, yaw: number): void;
  /** One step of the clock. */
  tick(): void;
  dispose(): void;
}
export function makeHolding(key: Missing['key'], glow: Val<number>): Holding {
  const grip = GRIPS[key];
  const figure = makeFigure(`item_${key}`, glow);
  const root = new THREE.Group();
  root.position.set(...toBody(FIGURES[grip.who], grip.at));
  const lean = new THREE.Group();
  const lies = new THREE.Group();
  const [x, y, z] = toBody(FIGURES[`item_${key}`], grip.by);
  figure.root.rotation.y = 0;
  figure.root.position.set(-x, -y, -z);
  lies.add(figure.root);
  lies.rotation.z = grip.turn;
  lies.scale.setScalar(grip.size);
  lean.add(lies);
  root.add(lean);
  const home = root.position.clone();
  let angle = 0.9;
  let to = angle;
  return {
    root,
    step(dt, t, use, yaw) {
      if (key === 'hand') {
        if (use > 0.02) to = angle += dt * SPINS * use;
        else angle += (to - angle) * Math.min(1, dt * 14);
        root.rotation.y = -yaw;
        root.position.set(home.x + Math.sin(-yaw) * BEFORE, home.y + ABOVE, home.z + Math.cos(yaw) * BEFORE);
        lean.rotation.x = LEANS;
        lies.rotation.z = grip.turn - angle;
        return;
      }
      if (key === 'seed') {
        const hum = Math.sin(t * 7) * use;
        root.position.y = home.y + Math.abs(hum) * 0.05;
        lean.rotation.z = Math.sin(t * 1.1) * 0.05 + Math.sin(t * 3.5) * 0.22 * use;
        lies.scale.setScalar(grip.size * (1 + hum * 0.05));
        return;
      }
      lean.rotation.z = THREE.MathUtils.lerp(grip.rest + Math.sin(t * 1.2) * 0.04, grip.used + Math.sin(t * 5) * 0.07, use);
      // Blown full of air, a little, again and again.
      lies.scale.setScalar(grip.size * (1 + Math.max(0, Math.sin(t * 9)) * 0.05 * use));
    },
    tick() {
      to += TICK;
    },
    dispose: figure.dispose,
  };
}
