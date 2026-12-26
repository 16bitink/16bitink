/** How a lantern crab looks: three bodies cut from one photo, legs that walk, and a lamp. Alone and with friends it is the same. */
import * as THREE from 'three';
import { tex } from '../engine/assets';
import type { Lamp } from '../engine/glow';
import { relief, type Place } from '../engine/place';
import { seaMaterial, type Val } from '../engine/sea';
import type { Crab } from '../logic/crab';
import { makeCrabLegs, type CrabLegs } from './crabLegs';
import type { Morsel } from './food';
import { setLamp } from './world';

/** One cell of the picture is this wide and high for a crab of size 1. Its feet stand on the lower edge. */
const TALL = 2.9;
const ASPECT = 640 / 360;
/** The middle of its body above the seabed. */
export const MIDDLE = 0.8;
export const AMBER = '#ffab3c';
const RED = new THREE.Color('#ff2436');
const POWER = 2;
const GLOW = 2.6;
/** Its shell is dark: this lifts it off the rock. */
const BRIGHT = 1.7;
/** Farther away than this its legs rest. */
const SEEN = 26;

type Pose = 'stand' | 'claws' | 'shell';
const CELLS: Readonly<Record<Pose, readonly [column: number, row: number]>> = { stand: [0, 1], claws: [0, 0], shell: [1, 0] };
const poseOf = (c: Pick<Crab, 'mood'>): Pose => {
  if (c.mood === 'hide') return 'shell';
  if (c.mood === 'threat' || c.mood === 'pinch') return 'claws';
  return 'stand';
};

/** The crab photo pressed into a dome, showing one of its three bodies. */
function cell([column, row]: readonly [number, number]): THREE.BufferGeometry {
  const g = relief(ASPECT, 0.3).translate(0, 0.03, 0);
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 0.99 + 0.005 + column) / 2, (uv.getY(i) * 0.99 + 0.005 + row) / 2);
  return g;
}

export interface CrabLook {
  readonly state: Pick<Crab, 'mood' | 'x' | 'clock'>;
  /** The seabed under it, and how far it walked in this frame. */
  readonly floor: number;
  readonly moved: number;
  /** You can eat it. */
  readonly meal: boolean;
  /** Where you are along the sea. */
  readonly youX: number;
}
export interface CrabBody extends Morsel {
  readonly lamp: Lamp;
  look(dt: number, now: CrabLook): void;
  /** Gone, or back and growing from nothing. */
  show(on: boolean): void;
}
/** All crabs of a place share the shapes. */
export type CrabShapes = Readonly<Record<Pose, THREE.BufferGeometry>>;
export const crabShapes = (): CrabShapes => ({ stand: cell(CELLS.stand), claws: cell(CELLS.claws), shell: cell(CELLS.shell) });

export function makeCrabBody(place: Place, looks: CrabShapes, size: number, x: number, floor: number, i: number, floorAt: (x: number, y: number) => number): CrabBody {
  const glow: Val<number> = { value: GLOW };
  const dread: Val<number> = { value: 0 };
  const skin = seaMaterial({ map: tex('crab'), normals: tex('crab_n'), kind: 'relief', cut: true, wet: 1, near: 0.35, glow, dread });
  skin.color.setScalar(BRIGHT);
  const root = new THREE.Group();
  const pose = (name: Pose): THREE.Mesh => {
    const mesh = new THREE.Mesh(looks[name], skin);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.scale.setScalar(TALL);
    mesh.position.y = -MIDDLE;
    mesh.visible = name === 'stand';
    root.add(mesh);
    return mesh;
  };
  const meshes = { stand: pose('stand'), claws: pose('claws'), shell: pose('shell') };
  const legs: CrabLegs = makeCrabLegs(root, skin, TALL, MIDDLE, i * 0.37);
  root.position.set(x, floor + MIDDLE * size, 0);
  place.group.add(root);
  const lamp = place.lamp(x, floor + 0.8, 0.9, AMBER, POWER, size * 1.6, { shine: 0.35, behind: 1.6 });
  /** 1 just after its pose changed, for a small bounce. */
  let pop = 0;
  let shape: Pose = 'stand';
  const c: CrabBody = {
    root, lamp, size, shown: size, caught: null, from: new THREE.Vector3(), color: AMBER, stun: 0,
    look(dt, { state, floor: ground, moved, meal, youX }) {
      const want = poseOf(state);
      if (want !== shape) {
        if (want === 'claws' || want === 'shell' || shape === 'claws' || shape === 'shell') pop = 1;
        meshes[shape].visible = false;
        meshes[want].visible = true;
        shape = want;
      }
      pop = Math.max(0, pop - dt * 5);
      c.shown += (c.size - c.shown) * Math.min(1, dt * 5);
      const hop = Math.sin(pop * Math.PI) * 0.14;
      root.scale.set(c.shown * (1 - hop), c.shown * (1 + hop), c.shown);
      legs.show(want === 'stand');
      if (want === 'stand' && Math.abs(youX - state.x) < SEEN) {
        const { sway, rise, lean } = legs.step(dt, moved / c.shown, state.clock, (at) => (floorAt(state.x + at * c.shown, ground + 0.6) - ground) / c.shown);
        meshes.stand.position.set(sway, rise - MIDDLE, 0);
        meshes.stand.rotation.z = lean;
      }
      const angry = state.mood === 'threat' || state.mood === 'pinch' ? 1 : 0;
      glow.value += (GLOW * (1 + angry * 1.2) - glow.value) * Math.min(1, dt * 10);
      dread.value += ((meal ? 0 : 0.45 + angry * 0.55) - dread.value) * Math.min(1, dt * 8);
      lamp.color.set(AMBER).lerp(RED, dread.value * 0.85);
      lamp.p.set(root.position.x, root.position.y, 0.9);
      setLamp(lamp, POWER * (1 + angry), c.size * (1.6 + angry * 0.8));
    },
    show(on) {
      if (on === root.visible) return;
      root.visible = on;
      if (on) c.shown = 0.01;
      else setLamp(lamp, 0, 0);
    },
  };
  return c;
}
