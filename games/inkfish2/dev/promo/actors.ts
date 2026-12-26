/** The game's fish, posed from numbers instead of from the last frame. */
import type * as THREE from 'three';
import { makeFish, type Fish, type Shape } from '../../src/engine/fish';
import type { Lamp } from '../../src/engine/glow';
import type { Place } from '../../src/engine/place';

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly size: number;
  /** 0 looks right, PI looks left, below 0 turns the nose towards the camera. */
  readonly yaw?: number;
  /** Nose up, in radians. */
  readonly pitch?: number;
  readonly roll?: number;
  /** How far the mouth is open. Above 1 is wider than in the game. */
  readonly gape?: number;
  /** Where the tail is in its beat, and how far it swings. */
  readonly swim?: number;
  readonly beat?: number;
  /** Times the species' own glow. */
  readonly glow?: number;
  /** Strength of the light it throws on its surroundings. */
  readonly lamp?: number;
  /** Squash along the body: above 0 is longer and thinner. */
  readonly stretch?: number;
}
/** Where the closed lips are on a fish of size 1. */
const LIPS = { x: 1.93, y: -0.12 };
type Point3 = { readonly x: number; readonly y: number; readonly z: number };
/** A spot on the fish, given along its body (`along` forwards, `up`) for size 1, as a place in the sea. */
export function spotOn({ x, y, z = 0, size, yaw = 0, pitch = 0 }: Pose, along: number, up: number): Point3 {
  const ahead = (along * Math.cos(pitch) - up * Math.sin(pitch)) * size;
  return { x: x + ahead * Math.cos(yaw), y: y + (along * Math.sin(pitch) + up * Math.cos(pitch)) * size, z: z - ahead * Math.sin(yaw) };
}
/** A pose given by where the lips are, so a bite lands where it should. */
export function byLips(lips: Point3, look: Omit<Pose, 'x' | 'y' | 'z'>): Pose {
  const off = spotOn({ ...look, x: 0, y: 0 }, LIPS.x, LIPS.y);
  return { ...look, x: lips.x - off.x, y: lips.y - off.y, z: lips.z - off.z };
}
export interface Actor { readonly fish: Fish; set(pose: Pose | null): void }

export function makeActor(place: Place, kind: Shape, skin: string, light: string, halo: number): Actor {
  const fish = makeFish(place.group, kind, skin, 1, light);
  const lamp: Lamp = place.lamp(0, 0, 0, light, 0, 0, { always: true, behind: 1.6, shine: 0.7 });
  const root: THREE.Group = fish.root;
  return {
    fish,
    set(p) {
      root.visible = p !== null;
      lamp.power = p ? (p.lamp ?? 1) * 1.6 : 0;
      lamp.halo = p ? halo * p.size * (p.lamp ?? 1) : 0;
      if (!p) return;
      const s = p.stretch ?? 0;
      root.position.set(p.x, p.y, p.z ?? 0);
      root.rotation.set(p.roll ?? 0, p.yaw ?? 0, 0, 'YXZ');
      root.scale.set(p.size * (1 + s), p.size * (1 - s * 0.6), p.size);
      fish.inner.rotation.z = p.pitch ?? 0;
      fish.gape.value = p.gape ?? 0;
      fish.swim.phase.value = p.swim ?? 0;
      fish.swim.beat.value = p.beat ?? 0.2;
      fish.glow.value = fish.base * (p.glow ?? 1);
      lamp.p.set(p.x, p.y, (p.z ?? 0) + 0.9);
    },
  };
}
