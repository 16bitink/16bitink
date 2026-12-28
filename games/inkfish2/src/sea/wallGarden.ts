/** Gardens on the walls of the Warm Deep: knots of coral that grow out of the rock behind you, each hall with the plants of its own sea. */
import * as THREE from 'three';
import type { Biome } from '../engine/biomes';
import { biomeOf } from '../engine/biomes';
import { PLANT_LOOK, plantMaterial, relief, seeded, type Place } from '../engine/place';
import type { Point } from '../levels/types';
import { VEINS } from './warmDeep';
import { HALLS, insideOf, PEARL } from './warmHalls';

interface Knot { readonly at: Point; readonly biome: Biome; readonly seed: number; readonly size: number }
/** Knots in each hall, and between the halls one every so many units of the way. */
const IN_HALL = 15;
const APART = 17;
const LEAVES = 5;
const DEPTH = -4.3;
/** Nothing grows this near the pearl. */
const CLEAR = PEARL + 3.5;

function knots(): readonly Knot[] {
  const out: Knot[] = [];
  const free = (at: Point, far: number): boolean => out.every((k) => Math.hypot(k.at[0] - at[0], k.at[1] - at[1]) > far);
  HALLS.forEach((h, n) => {
    const rnd = seeded(n * 911 + 77);
    for (let i = 0, made = 0; i < 400 && made < IN_HALL; i++) {
      const at: Point = [h.at[0] + (rnd() * 2 - 1) * h.half[0], h.at[1] + (rnd() * 2 - 1) * h.half[1]];
      if (insideOf(h, at) < 0.12 || Math.hypot(at[0] - h.at[0], at[1] - h.at[1]) < CLEAR || !free(at, 6.5)) continue;
      out.push({ at, biome: biomeOf(h.key), seed: n * 100 + i, size: 2.5 + rnd() * 1.5 });
      made++;
    }
  });
  const rnd = seeded(4242);
  for (const { path } of VEINS) for (let i = 1; i < path.length; i++) {
    const [[ax, ay], [bx, by]] = [path[i - 1]!, path[i]!];
    const long = Math.hypot(bx - ax, by - ay);
    for (let d = APART / 2; d < long; d += APART) {
      const off = (rnd() - 0.5) * 11;
      const at: Point = [ax + ((bx - ax) * d - (by - ay) * off) / long, ay + ((by - ay) * d + (bx - ax) * off) / long];
      if (HALLS.every((h) => insideOf(h, at) <= 0) && free(at, 9)) out.push({ at, biome: biomeOf('heart'), seed: 1000 + out.length, size: 2 + rnd() * 1.4 });
    }
  }
  return out;
}
let all: readonly Knot[] | undefined;

/** What there is to plant between `left` and `right`, one thing a frame. */
export function wallGardens(p: Place, left: number, right: number): (() => void)[] {
  all ??= knots();
  const here = all.filter(({ at: [x] }) => x >= left && x < right);
  const kinds = [...new Set(here.flatMap((k) => k.biome.plants))];
  const spots = new Map(kinds.map((kind) => [kind, [] as THREE.Matrix4[]]));
  const o = new THREE.Object3D();
  for (const k of here) {
    if (p.field.solid(...k.at) < 1) continue;
    const rnd = seeded(k.seed * 7 + 3);
    const lean = rnd() * Math.PI * 2;
    for (let i = 0; i < LEAVES; i++) {
      const kind = k.biome.plants[(i * 3 + Math.floor(rnd() * 2) + k.seed) % 4]!;
      const roll = lean + ((i + rnd() * 0.5) / LEAVES) * Math.PI * 2;
      const size = k.size * (0.7 + rnd() * 0.5);
      // Its foot is in the wall, its tip comes a little towards you.
      o.position.set(k.at[0] - Math.sin(roll) * 0.25, k.at[1] + Math.cos(roll) * 0.25, DEPTH + i * 0.09);
      o.rotation.set(0.35, 0, roll, 'ZXY');
      o.scale.setScalar(size);
      o.updateMatrix();
      spots.get(kind)!.push(o.matrix.clone());
      if (i === 0) p.lamp(...k.at, DEPTH + 2, PLANT_LOOK[kind].light[0], 3.4, k.size * 1.5, { shine: 0.5, behind: 1 });
    }
  }
  return [...spots].filter(([, list]) => list.length).map(([kind, list]) => () => {
    const m = new THREE.InstancedMesh(relief(...PLANT_LOOK[kind].shape), plantMaterial(kind, { value: PLANT_LOOK[kind].glow * 1.3 }), list.length);
    list.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.receiveShadow = true;
    m.frustumCulled = false;
    p.group.add(m);
  });
}
