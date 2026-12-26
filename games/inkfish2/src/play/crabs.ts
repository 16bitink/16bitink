/** Lantern crabs on the seabed. A small one is a meal that hides in its shell; a big one pinches. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { tex } from '../engine/assets';
import type { Lamp } from '../engine/glow';
import { relief } from '../engine/place';
import { seaMaterial, type Val } from '../engine/sea';
import { floorBelow } from '../levels/field';
import type { CrabHome } from '../levels/types';
import { crabAt, pinchReach, shut, stepCrab, trackOf, type Crab, type Track } from '../logic/crab';
import { makeCrabLegs, type CrabLegs } from './crabLegs';
import { edible, gain, pullIn, relish, seek, type Morsel } from './food';
import { crystalAt, hurt, setLamp, type World } from './world';

/** One cell of the picture is this wide and high for a crab of size 1. Its feet stand on the lower edge. */
const TALL = 2.9;
const ASPECT = 640 / 360;
/** The middle of its body above the seabed. */
const MIDDLE = 0.8;
const AMBER = '#ffab3c';
const RED = new THREE.Color('#ff2436');
const POWER = 2;
const GLOW = 2.6;
/** Its shell is dark: this lifts it off the rock. */
const BRIGHT = 1.7;
const WORTH = 3;
/** Seconds until another one comes, once you are out of sight. */
const AWAY = 25;
const UNSEEN = 14;
/** Farther away than this its legs rest. */
const SEEN = 26;
const SHOCKED = 4;
const NOTICE = 6;

type Pose = 'stand' | 'claws' | 'shell';
const CELLS: Readonly<Record<Pose, readonly [column: number, row: number]>> = { stand: [0, 1], claws: [0, 0], shell: [1, 0] };
const poseOf = (c: Crab): Pose => {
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

interface Walker extends Morsel {
  readonly home: CrabHome;
  readonly track: Track;
  readonly legs: CrabLegs;
  /** One for each pose; only one shows. */
  readonly meshes: Readonly<Record<Pose, THREE.Mesh>>;
  readonly glow: Val<number>;
  readonly dread: Val<number>;
  readonly lamp: Lamp;
  state: Crab;
  floor: number;
  away: number;
  /** 1 just after its pose changed, for a small bounce. */
  pop: number;
  shape: Pose;
}

/** Draws them and moves them. Called once a frame. */
export function makeCrabs(w: World, homes: readonly CrabHome[]): (dt: number, lose: () => void) => void {
  const { place, you } = w;
  const { field } = place;
  const looks: Readonly<Record<Pose, THREE.BufferGeometry>> = { stand: cell(CELLS.stand), claws: cell(CELLS.claws), shell: cell(CELLS.shell) };
  const floorAt = (x: number, y: number): number => floorBelow(field, x, y);
  let told = { small: false, big: false };

  const crabs = homes.map((home, i): Walker => {
    const glow = { value: GLOW };
    const dread = { value: 0 };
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
    const legs = makeCrabLegs(root, skin, TALL, MIDDLE, i * 0.37);
    const floor = floorAt(home.x, home.y);
    root.position.set(home.x, floor + MIDDLE * home.size, 0);
    place.group.add(root);
    return {
      home, meshes, legs, glow, dread, root, size: home.size, shown: home.size, caught: null, from: new THREE.Vector3(), color: AMBER, stun: 0,
      track: trackOf(floorAt, field.solid, [home.x, home.y], home.size, (x, y) => crystalAt(w, x, y, 0.5)),
      lamp: place.lamp(home.x, home.y, 0.9, AMBER, POWER, home.size * 1.6, { shine: 0.35, behind: 1.6 }),
      state: crabAt(home.x, i % 2 ? 1 : -1, i * 2), floor, away: 0, pop: 0, shape: 'stand',
    };
  });

  function eaten(c: Walker): void {
    relish(w, AMBER, true);
    sound.play('shatter', { pitch: 1.8, gain: 0.35 });
    c.caught = null;
    c.away = AWAY;
    c.root.visible = false;
    setLamp(c.lamp, 0, 0);
    w.eaten++;
    w.say('Crunch! A lantern crab!');
    gain(w, WORTH);
  }

  /** True while it is gone. */
  function waiting(c: Walker, dt: number): boolean {
    if (c.away <= 0) return false;
    c.away = Math.max(0.01, c.away - dt);
    const p = you.root.position;
    if (c.away > 0.01 || Math.hypot(p.x - c.home.x, p.y - c.floor) < UNSEEN) return true;
    c.away = 0;
    c.state = crabAt(c.home.x);
    c.floor = floorAt(c.home.x, c.home.y);
    c.shown = 0.01;
    c.root.visible = true;
    return false;
  }

  function hint(prey: boolean, gap: number): void {
    const kind = prey ? 'small' : 'big';
    if (told[kind] || gap > NOTICE || !w.steering) return;
    told = { ...told, [kind]: true };
    w.say(prey ? 'A lantern crab! It hides in its shell. Wait, or dash to crack it.' : 'Raised claws pinch! Eat this crab once you are bigger.', 4.5);
  }

  function pinch(c: Walker, lose: () => void): void {
    const q = c.root.position;
    place.burst(q.x, q.y + c.size * 0.8, '#ff5a1c', 30, 5);
    if (w.own.shock) {
      c.state = { ...c.state, mood: 'hide', left: SHOCKED };
      place.burst(you.root.position.x, you.root.position.y, '#ffe14b', 90, 11, 1.4);
      w.say('Shocked it!');
    } else c.state = { ...c.state, mood: 'rest', left: 1.7 };
    hurt(w, Math.sign(you.root.position.x - q.x) || 1, lose);
  }

  /** `moved` is how far it walked in this frame. */
  function draw(c: Walker, dt: number, moved: number): void {
    const { state } = c;
    const want = poseOf(state);
    if (want !== c.shape) {
      if (want === 'claws' || want === 'shell' || c.shape === 'claws' || c.shape === 'shell') c.pop = 1;
      c.meshes[c.shape].visible = false;
      c.meshes[want].visible = true;
      c.shape = want;
    }
    c.pop = Math.max(0, c.pop - dt * 5);
    c.shown += (c.size - c.shown) * Math.min(1, dt * 5);
    const hop = Math.sin(c.pop * Math.PI) * 0.14;
    c.root.scale.set(c.shown * (1 - hop), c.shown * (1 + hop), c.shown);
    c.legs.show(want === 'stand');
    if (want === 'stand' && Math.abs(you.root.position.x - state.x) < SEEN) {
      const { sway, rise, lean } = c.legs.step(dt, moved / c.shown, state.clock, (x) => (floorAt(state.x + x * c.shown, c.floor + 0.6) - c.floor) / c.shown);
      const body = c.meshes.stand;
      body.position.set(sway, rise - MIDDLE, 0);
      body.rotation.z = lean;
    }
    const angry = state.mood === 'threat' || state.mood === 'pinch' ? 1 : 0;
    c.glow.value += (GLOW * (1 + angry * 1.2) - c.glow.value) * Math.min(1, dt * 10);
    c.dread.value += ((edible(w, c) ? 0 : 0.45 + angry * 0.55) - c.dread.value) * Math.min(1, dt * 8);
    c.lamp.color.set(AMBER).lerp(RED, c.dread.value * 0.85);
    c.lamp.p.set(c.root.position.x, c.root.position.y, 0.9);
    setLamp(c.lamp, POWER * (1 + angry), c.size * (1.6 + angry * 0.8));
  }

  function step(c: Walker, dt: number, lose: () => void): void {
    if (waiting(c, dt)) return;
    if (c.caught !== null) {
      if (pullIn(you, c, dt)) eaten(c);
      else c.root.scale.setScalar(c.shown);
      return;
    }
    const p = you.root.position;
    const q = c.root.position;
    const gap = Math.hypot(p.x - q.x, p.y - q.y);
    const prey = edible(w, c);
    const open = w.steering && w.safe <= 0 && w.air <= 0;
    const { mood: before, x: from } = c.state;
    c.state = stepCrab(c.state, dt, { youX: p.x, gap, prey, open, size: c.size, you: you.size }, c.track);
    if (c.state.mood === 'threat' && before !== 'threat') sound.play('growl', { gain: 0.3, pitch: 1.9 });
    if (c.state.mood === 'hide' && before === 'walk') sound.play('knock', { gain: 0.4, pitch: 1.8 });
    c.floor = floorAt(c.state.x, c.floor + 0.8);
    // It jumps at you as it pinches.
    const jump = c.state.mood === 'pinch' ? Math.sin(Math.min(1, c.state.left / 0.3) * Math.PI) * 0.55 * c.size : 0;
    q.set(c.state.x, c.floor + MIDDLE * c.shown + jump, 0);
    hint(prey, gap);
    if (c.state.mood === 'pinch' && open && !prey && gap < pinchReach(c.size, you.size)) pinch(c, lose);
    if (!shut(c.state, you.v.length())) seek(w, c);
    draw(c, dt, c.state.x - from);
  }

  return (dt, lose) => crabs.forEach((c) => step(c, dt, lose));
}
