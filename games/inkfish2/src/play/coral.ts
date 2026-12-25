import * as THREE from 'three';
import type { Lamp } from '../engine/glow';
import { PLANT_LOOK, plantMaterial, relief, type Place } from '../engine/place';
import { floorBelow } from '../levels/field';
import type { Point } from '../levels/types';

/** Tall plants behind, low ones in front, and a hollow between them to hide in: which of the biome's plants, x, z, size. */
const GROVE: readonly (readonly [0 | 1 | 2 | 3, number, number, number])[] = [
  [1, -2.3, -1.7, 3.5], [0, 0, -2, 3.9], [2, 2.2, -1.6, 3.1],
  [3, -1.7, 0.75, 1.35], [2, 1.9, 0.7, 1.45],
];
const MINT = '#7dffd9';
const DIM = 0.75;

export interface CoralHome {
  /** The middle of the hollow. */
  readonly at: Point;
  /** 0 to 1: how much of the family is home. The coral blooms with it. */
  readonly full: { value: number };
  step(dt: number, t: number): void;
}

/** A coral grove where the little ones can hide. */
export function makeCoralHome(place: Place, [x, from]: Point): CoralHome {
  const at: Point = [x, floorBelow(place.field, x, from) + 1.35];
  const plants = GROVE.map(([which, dx, z, size]) => {
    const kind = place.biome.plants[which];
    const glow = { value: 1 };
    const mesh = new THREE.Mesh(relief(...PLANT_LOOK[kind].shape), plantMaterial(kind, glow));
    mesh.scale.setScalar(size);
    mesh.position.set(x + dx, Math.min(at[1] - 1.1, floorBelow(place.field, x + dx, from)) - 0.12 * size, z);
    mesh.castShadow = mesh.receiveShadow = true;
    place.group.add(mesh);
    return { glow, own: PLANT_LOOK[kind].glow };
  });
  const lamp: Lamp = place.lamp(x, at[1] + 0.6, 0.2, MINT, 3, 5.5, { shine: 0.55, behind: 2.6, always: true });
  const full = { value: 0 };
  let shown = 0;
  return {
    at,
    full,
    step(dt, t) {
      shown += (full.value - shown) * Math.min(1, dt * 1.6);
      const beat = Math.sin(t * 1.8) * 0.12;
      for (const p of plants) p.glow.value = p.own * (DIM + shown * 1.1 + beat);
      lamp.power = 3 + shown * 3 + beat * 3;
      lamp.halo = 5.5 + shown * 2 + beat * 3;
    },
  };
}
