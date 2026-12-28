/** Something small to take that floats in the water: a rune stone, or what somebody in the story misses. It comes when you are near. */
import * as THREE from 'three';
import { loadPictures, tex } from '../engine/assets';
import { relief, type Place } from '../engine/place';
import { seaMaterial } from '../engine/sea';
import type { Point } from '../levels/types';
import { setLamp } from '../play/world';
import { makeFigure } from './figures/figure';
import { isFigure } from './figures/shapes';

const BOB = 0.16;
const DEPTH = -0.7;

export interface Floating { step(at: Point, shows: boolean, t: number, scale?: number): void }
/** `picture` is one of the figures, or a stone `sight_<key>` with a carved front. */
export function makeFloating(place: Place, picture: string, look: { readonly tall: number; readonly aspect?: number; readonly light: string }): Floating {
  const figure = isFigure(picture) ? picture : undefined;
  const map = figure ? `fig_${figure}` : picture;
  const names = [map, `${map}_n`] as const;
  const lamp = place.lamp(0, 0, 0.6, look.light, 0, 0, { shine: 0.7, behind: 2 });
  const glow = { value: 1 };
  const seed = Math.random() * 6;
  let body: THREE.Object3D | undefined;
  let asked = false;
  /** A stone stands on its foot, a figure hangs from its middle. */
  const foot = figure ? 0 : 0.47;
  function build(): void {
    body = figure ? new THREE.Group().add(makeFigure(figure, glow).root)
      : new THREE.Mesh(relief(look.aspect ?? 1, 0.12), seaMaterial({ map: tex(names[0]), normals: tex(names[1]), kind: 'relief', cut: true, wet: 0.4, glow }));
    place.group.add(body);
  }
  return {
    step([x, y], shows, t, scale = 1) {
      if (shows && !asked) {
        asked = true;
        loadPictures(names).then(build).catch((err: unknown) => {
          asked = false;
          console.warn('[inkfish2] a picture is missing', err);
        });
      }
      lamp.p.set(x, y, 0.6);
      setLamp(lamp, shows ? (2.6 + 0.5 * Math.sin(t * 2)) * scale : 0, shows ? 2.6 * scale : 0);
      if (!body) return;
      body.visible = shows;
      body.scale.setScalar(look.tall * scale);
      glow.value = 1 + 0.35 * Math.sin(t * 2);
      body.position.set(x, y - look.tall * scale * foot + Math.sin(t * 1.1 + seed) * BOB, DEPTH);
      body.rotation.y = Math.sin(t * 0.7 + seed) * 0.35;
      body.rotation.z = figure ? Math.sin(t * 0.9 + seed) * 0.12 : 0;
    },
  };
}
