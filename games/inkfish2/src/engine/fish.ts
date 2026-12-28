import * as THREE from 'three';
import { lipsOf } from '../logic/bodies';
import { shape, tex } from './assets';
import type { Lamp } from './glow';
import { cutMouth, makeInside, type Cut, type MouthId } from './jaw';
import { seaMaterial, type Val } from './sea';

/** Each one has a model, a picture and a normal map under its own name. */
export type Shape = MouthId | 'prey' | 'leaflet' | 'flurry' | 'amber' | 'blush';
export type PreySkin = 'prey' | 'ember' | 'rose' | 'leaflet' | 'iris' | 'aqua' | 'flurry' | 'mint' | 'lilac' | 'amber' | 'jade' | 'azure' | 'blush' | 'honey' | 'plum';
export const PREY_COLORS: Readonly<Record<PreySkin, string>> = { prey: '#a8ff3c', ember: '#ff8a2a', rose: '#ff4be0', leaflet: '#ff5a9e', iris: '#b07bff', aqua: '#5ff0ff', flurry: '#ffe04a', mint: '#5fffa8', lilac: '#b46aff', amber: '#ffa02a', jade: '#3cffb0', azure: '#5a8aff', blush: '#ff8a6a', honey: '#ffd84a', plum: '#ff6af0' };
/** How bright the markings are, how strongly nearby lamps light the skin, and whether the mouth opens. */
interface Species { readonly glow: number; readonly near: number; readonly bites: boolean; /** How much a long body snakes. */ readonly wave?: number; /** A flat forehead: the photo folds back over the front, or it would smear there. */ readonly blunt?: number }
const SPECIES: Readonly<Record<Shape, Species>> = {
  player: { glow: 0.8, near: 0.28, bites: true }, hunter: { glow: 2.4, near: 0.6, bites: true }, prey: { glow: 0.5, near: 0.28, bites: false },
  skipper: { glow: 0.3, near: 0.18, bites: true }, barkjaw: { glow: 2.6, near: 0.7, bites: true }, eel: { glow: 1.5, near: 0.55, bites: true, wave: 0.13 }, leaflet: { glow: 0.35, near: 0.28, bites: false },
  hailback: { glow: 1.6, near: 0.5, bites: true, blunt: 0.09 },
  reefback: { glow: 1.7, near: 0.6, bites: true, blunt: 0.1 },
  icebreaker: { glow: 0.35, near: 0.2, bites: true }, frostjaw: { glow: 2.6, near: 0.7, bites: true }, flurry: { glow: 0.3, near: 0.28, bites: false },
  gildfin: { glow: 0.55, near: 0.22, bites: true }, wardjaw: { glow: 2.4, near: 0.7, bites: true, blunt: 0.09 }, amber: { glow: 0.3, near: 0.28, bites: false },
  emberjaw: { glow: 2.2, near: 0.7, bites: true, blunt: 0.07 }, blush: { glow: 0.3, near: 0.28, bites: false },
  warden: { glow: 1.7, near: 0.55, bites: true, blunt: 0.09 },
  moonback: { glow: 1, near: 0.4, bites: true, blunt: 0.05 },
  duskmane: { glow: 0.9, near: 0.45, bites: true, blunt: 0.06 },
};
const canBite = (kind: Shape): kind is MouthId => SPECIES[kind].bites;

export interface Fish {
  readonly root: THREE.Group;
  readonly inner: THREE.Group;
  readonly swim: { readonly phase: Val<number>; readonly beat: Val<number> };
  readonly gape: Val<number>;
  readonly mark: Val<THREE.Color>;
  /** Extra fin length, 0 and up. */
  readonly fin: Val<number>;
  readonly glow: Val<number>;
  /** 0 to 1: how red its edge is, because it is too big for you to eat. */
  readonly dread: Val<number>;
  /** 0 to 1: how much of it has turned into light, from the tail. */
  readonly fade: Val<number>;
  /** What `dread` takes from its glow, 0 to 1. */
  dim: number;
  readonly v: THREE.Vector2;
  readonly from: THREE.Vector3;
  readonly color: string;
  base: number;
  size: number;
  /** The size on screen, easing towards `size`. */
  shown: number;
  yaw: number;
  dir: number;
  /** Where its body turns to, when that is ahead of `dir`: something huge comes round before its mouth does. */
  facing?: number;
  /** How far it wants its mouth open this frame, 0 to 1. */
  want: number;
  shut: number;
  chomp: number;
  flash: number;
  stun: number;
  /** 0 to 1 while being pulled into a mouth, else null. */
  caught: number | null;
  speed: number;
  bob: number;
  lamp?: Lamp;
}

interface Kit { readonly body: Cut; readonly fins: THREE.BufferGeometry }
let sheet: THREE.PlaneGeometry | undefined;
const kits = new Map<Shape, Kit>();
const planar = new Set<string>();

/** The side photo is laid straight onto the body. */
function skinned(name: Shape): THREE.BufferGeometry {
  const g = shape(name);
  if (planar.has(name)) return g;
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const fold = SPECIES[name].blunt ?? 0;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / 4 + 0.5 - fold * THREE.MathUtils.smoothstep(n.getX(i), 0.25, 1);
    uv[i * 2 + 1] = p.getY(i) / 2.25 + 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  planar.add(name);
  return g;
}

function kitFor(name: Shape, fins: THREE.PlaneGeometry): Kit | undefined {
  if (!canBite(name)) return undefined;
  const known = kits.get(name);
  if (known) return known;
  const kit = { body: cutMouth(skinned(name), name), fins: cutMouth(fins, name, 3).geometry };
  kits.set(name, kit);
  return kit;
}

export function makeFish(parent: THREE.Object3D, kind: Shape, skin: string, size: number, color = '#ffffff'): Fish {
  sheet ??= new THREE.PlaneGeometry(4, 2.25, 26, 4);
  const kit = kitFor(kind, sheet);
  const swim = { phase: { value: Math.random() * 9 }, beat: { value: 0.1 } };
  const gape = { value: 0 };
  const mark = { value: new THREE.Color('#fff') };
  const fin = { value: 0 };
  const glow = { value: SPECIES[kind].glow };
  const dread = { value: 0 };
  const fade = { value: 0 };
  const look = {
    kind: 'fish' as const, gape, mark, glow, dread, gone: fade, map: tex(skin), normals: tex(`${kind}_n`), swim, wet: 1,
    near: SPECIES[kind].near, wave: SPECIES[kind].wave ?? 0, ...(kit ? { hinge: kit.body.line.hinge } : {}),
  };
  const body = new THREE.Mesh(kit ? kit.body.geometry : skinned(kind), seaMaterial(look));
  const fins = new THREE.Mesh(kit ? kit.fins : sheet, seaMaterial({ ...look, fin, cut: true, thin: 1, wet: 0.6 }));
  body.receiveShadow = true;
  fins.castShadow = true;
  const inner = new THREE.Group();
  inner.add(body, fins);
  if (kit && canBite(kind)) inner.add(makeInside(kind, kit.body, gape));
  const root = new THREE.Group();
  root.add(inner);
  root.scale.setScalar(size);
  parent.add(root);
  return {
    root, inner, swim, gape, mark, fin, glow, dread, fade, dim: 0, color, base: SPECIES[kind].glow, size, shown: size, v: new THREE.Vector2(), from: new THREE.Vector3(),
    yaw: 0, dir: 1, want: 0, shut: 0, chomp: 0, flash: 0, stun: 0, caught: null, speed: 1, bob: Math.random() * 6,
  };
}

/** Where the lips are now. `reach` 1 is the nose, less is further back in the throat. */
export function mouthAt(f: Fish, out: THREE.Vector3, reach = 1): THREE.Vector3 {
  const { x, y } = lipsOf(f.root.position, f.dir, f.inner.rotation.z, f.shown, reach);
  return out.set(x, y, 0.2);
}

/** Points the whole fish along a direction at once, straight up or down as well. Call it after `pose`. */
export function point(f: Fish, ux: number, uy: number): void {
  f.dir = ux < 0 ? -1 : 1;
  f.yaw = f.root.rotation.y = ux < 0 ? Math.PI : 0;
  f.inner.rotation.z = Math.atan2(uy, Math.abs(ux));
}

/** Turning, tail beat, jaws and glow. Mouths open fast, shut faster, and stay shut for a moment after a bite. */
/** How fast a fish comes round. The heavier it is, the longer it takes. */
const TURNS = 7;
export function pose(f: Fish, dt: number): void {
  const ease = (rate: number): number => Math.min(1, dt * rate);
  f.shut = Math.max(0, f.shut - dt);
  const open = f.shut > 0 ? 0 : f.want;
  f.gape.value += (open - f.gape.value) * ease(open > f.gape.value ? 15 : 38);
  f.want = 0;
  const speed = f.v.length();
  f.yaw += (((f.facing ?? f.dir) > 0 ? -0.22 : Math.PI + 0.22) - f.yaw) * ease(TURNS / Math.min(3, Math.max(1, f.size)));
  f.shown += (f.size - f.shown) * ease(5);
  f.chomp = Math.max(0, f.chomp - dt * 4);
  f.stun = Math.max(0, f.stun - dt);
  f.flash = Math.max(0, f.flash - dt * 1.6);
  f.glow.value = f.base * (1 + f.flash * 1.6) * (f.stun > 0 ? 0.25 : 1) * (1 - f.dim * f.dread.value);
  const p = f.root.position;
  f.lamp?.p.set(p.x, p.y, p.z + 0.9);
  f.swim.phase.value += dt * (4.5 + speed * 1.7) * Math.min(1.4, 0.75 / Math.sqrt(f.size)) * (f.stun > 0 ? 0.2 : 1);
  f.swim.beat.value = 0.16 + Math.min(0.26, speed * 0.04);
  f.root.rotation.y = f.yaw;
  f.inner.rotation.z += (Math.atan2(f.v.y, Math.abs(f.v.x) + 1.4) * 0.75 - f.inner.rotation.z) * ease(7);
  const k = Math.sin(f.chomp * Math.PI) * 0.1;
  f.root.scale.set(f.shown * (1 + k), f.shown * (1 - k * 0.6), f.shown);
}
