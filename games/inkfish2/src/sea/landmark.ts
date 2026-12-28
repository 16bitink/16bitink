/** One great sight or gate, standing on the ground behind the fish. Its pictures come when you are near, and leave the graphics chip when you are far. */
import * as THREE from 'three';
import { loadPictures, tex } from '../engine/assets';
import { relief, type Place } from '../engine/place';
import { seaMaterial } from '../engine/sea';
import { floorBelow } from '../levels/field';
import { setLamp } from '../play/world';
import type { Sight } from './sights';

const NEAR = 58;
const FAR = 100;
/** Behind the fish, before the back wall. */
const DEPTH = -2.6;

/** What stands there: its picture is `sight_<key>`. */
export type Standing = Pick<Sight, 'key' | 'at' | 'tall' | 'aspect' | 'light'>;
export interface Landmark<T extends Standing = Sight> { readonly sight: T; /** Its middle. */ readonly y: number; step(x: number, t: number): void }

/** `bright`: how much of its light it gives now. */
export function makeLandmark<T extends Standing>(place: Place, sight: T, bright: () => number = () => 1): Landmark<T> {
  const [x, spot] = sight.at;
  const foot = floorBelow(place.field, x, spot);
  const y = foot + sight.tall * 0.5;
  const names = [`sight_${sight.key}`, `sight_${sight.key}_n`] as const;
  const glow = { value: 0.8 };
  const lamp = place.lamp(x, y, 0.2, sight.light, 0, 0, { shine: 0.45, behind: 3 });
  let mesh: THREE.Mesh | undefined;
  let asked = false;
  function build(): void {
    mesh = new THREE.Mesh(relief(sight.aspect, 0.3), seaMaterial({ map: tex(names[0]), normals: tex(names[1]), kind: 'relief', cut: true, wet: 0.35, glow }));
    mesh.position.set(x, foot - 0.15 * Math.min(1, sight.tall / 4), DEPTH);
    mesh.scale.setScalar(sight.tall);
    mesh.receiveShadow = true;
    place.group.add(mesh);
  }
  return {
    sight, y,
    step(you, t) {
      const far = Math.abs(you - x);
      if (far < NEAR && !asked) {
        asked = true;
        loadPictures(names).then(build).catch((err: unknown) => {
          asked = false;
          console.warn('[inkfish2] a sight is missing', err);
        });
      }
      if (!mesh) return;
      const shows = far < NEAR || (mesh.visible && far < FAR);
      if (mesh.visible && !shows) for (const n of names) tex(n).dispose();
      mesh.visible = shows;
      const pulse = 0.8 + 0.25 * Math.sin(t * 1.3);
      glow.value = pulse * bright();
      setLamp(lamp, shows ? (2.2 + pulse) * bright() : 0, shows ? sight.tall * 0.75 : 0);
    },
  };
}
