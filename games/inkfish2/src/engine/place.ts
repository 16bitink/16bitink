import * as THREE from 'three';
import { floorBelow, makeField, type Field } from '../levels/field';
import { highestWater } from '../levels/flood';
import { chunksOf } from '../logic/ice';
import type { Point, Terrain } from '../levels/types';
import { shape, tex } from './assets';
import { biomeOf, type Biome, type Plant } from './biomes';
import { makeIce, type IceView } from './ice';
import { makeHalos, makeJellies, makePlankton, makeShafts, makeSparks, useLamps, type Jelly, type Lamp } from './glow';
import { seaMaterial, shared } from './sea';
import { makeRing } from './ring';
import { makeSky } from './sky';
import type { Stage } from './stage';
import { makeLight, makeRock, makeSurface } from './terrain';

export interface LampLook { readonly behind?: number; readonly shine?: number; readonly always?: boolean }

/** A whole stretch of sea: rock, plants, jellyfish, lamps and particles. Levels and the level map are both places. */
export interface Place {
  readonly group: THREE.Group;
  readonly field: Field;
  readonly terrain: Terrain;
  readonly biome: Biome;
  readonly rnd: () => number;
  /** Hot vents on the seabed. */
  readonly vents: readonly Point[];
  /** Ice on the water, where there is any. */
  readonly ice?: IceView;
  /** 0 to 1, how bright the daylight is. */
  day: number;
  lamp(x: number, y: number, z: number, color: string, power: number, halo: number, look?: LampLook): Lamp;
  /** Takes lamps away for good. */
  douse(gone: ReadonlySet<Lamp>): void;
  /** 0 by day, 1 at night: the sky over the water changes. Only where there is a sky. */
  night(k: number): void;
  spark: ReturnType<typeof makeSparks>['add'];
  burst(x: number, y: number, color: string, count: number, speed: number, size?: number): void;
  /** A ring of light that runs outwards. */
  ring(x: number, y: number, color: string, reach: number): void;
  /** Something breaks the surface: drops fly up and rings run along the water. `power` is about 1 for a full-size leap. */
  splash(x: number, power: number): void;
  /** Breaks a hole through the rock that stays. False when there was no rock. Only in places made with `mayBreak`, where the giant can dig. */
  dig(x: number, y: number, r: number): boolean;
  /** Takes away the wall in front of a secret's rooms, and lets things grow in them. */
  openSecret(i: number): void;
  /** Holes dug and secrets opened so far. */
  holes: number;
  /** Hears of every hole, for the small map. */
  onDig?: (x: number, r: number) => void;
  /** Lightning, where the sky is stormy. */
  strike(): void;
  update(dt: number, t: number, x: number, y: number): void;
  dispose(): void;
}

const MAX_LAMPS = 800;
interface PlantLook { readonly shape: readonly [aspect: number, depth: number]; readonly glow: number; readonly light: readonly [string, number]; readonly sway?: number }
export const PLANT_LOOK: Readonly<Record<Plant, PlantLook>> = {
  finger: { shape: [1.31, 0.4], glow: 1.5, light: ['#25e6ff', 0.75] },
  fan: { shape: [1.62, 0.1], glow: 1.1, light: ['#ff2fc0', 0.5], sway: 1.4 },
  trumpet: { shape: [1.15, 0.35], glow: 1.2, light: ['#ff4f9e', 0.95] },
  dome: { shape: [1.5, 0.45], glow: 1.7, light: ['#4a62ff', 0.6] },
  fern: { shape: [1.07, 0.35], glow: 1.3, light: ['#ffe04a', 0.8] },
  kelp: { shape: [1.63, 0.14], glow: 0.45, light: ['#6dff5a', 0.5], sway: 1.8 },
  pitcher: { shape: [0.96, 0.35], glow: 0.9, light: ['#ffb84a', 0.9] },
  lily: { shape: [1.73, 0.45], glow: 0.45, light: ['#ff8a8a', 0.7] },
  plume: { shape: [1.37, 0.4], glow: 0.8, light: ['#4ab8ff', 0.8], sway: 0.8 },
  lace: { shape: [1.65, 0.14], glow: 0.5, light: ['#d07bff', 0.5], sway: 1 },
  bell: { shape: [1.43, 0.35], glow: 1.3, light: ['#5fffcf', 0.7], sway: 0.8 },
  star: { shape: [1.59, 0.45], glow: 0.6, light: ['#ff7ab0', 0.7] },
  tubes: { shape: [0.63 * 1.5, 0.35], glow: 1.1, light: ['#35f0ff', 0.8] },
  goldfan: { shape: [1.19, 0.12], glow: 0.45, light: ['#ffcf4a', 0.6], sway: 1.2 },
  lamps: { shape: [0.81 * 1.5, 0.35], glow: 1.3, light: ['#c07bff', 0.75], sway: 0.6 },
  lotus: { shape: [1.5, 0.45], glow: 0.6, light: ['#ffb05a', 0.6] },
  bulbs: { shape: [0.55 * 1.5, 0.35], glow: 0.9, light: ['#ffb84a', 0.85], sway: 0.6 },
  rosefan: { shape: [1.27, 0.12], glow: 0.4, light: ['#ff8fb0', 0.6], sway: 1.2 },
  curls: { shape: [0.57 * 1.5, 0.35], glow: 0.9, light: ['#ff9a5a', 0.8], sway: 0.7 },
  pearlcup: { shape: [1.52, 0.45], glow: 0.5, light: ['#ffd98a', 0.6] },
};
const DROPS = ['#ffffff', '#8fe9ff', '#ff9fe0'] as const;

export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A plant photo pressed into a shallow dome, so it turns, catches light and casts a shadow. Base on y = 0, 1 unit high. */
export function relief(aspect: number, depth: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(aspect, 1, 8, 6).translate(0, 0.47, 0);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) / aspect) * 2;
    const v = p.getY(i) * 1.6 - 0.6;
    p.setZ(i, depth * Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v))));
  }
  return g;
}

type Spot = readonly [x: number, y: number, z: number, size: number, turn: number];
function scatter(parent: THREE.Object3D, geo: THREE.BufferGeometry, material: THREE.Material, spots: readonly Spot[]): THREE.InstancedMesh | undefined {
  if (!spots.length) return undefined;
  const m = new THREE.InstancedMesh(geo, material, spots.length);
  const o = new THREE.Object3D();
  spots.forEach(([x, y, z, s, turn], i) => {
    o.position.set(x, y, z);
    o.rotation.y = turn;
    o.scale.setScalar(s);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

/** Takes away what grew where a hole is now. */
type Uproot = (x: number, y: number, r: number) => void;
const GONE = new THREE.Matrix4().makeScale(0, 0, 0);

interface Box { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }
const BARE = 3.6;
/** Plants on every ledge, or on those inside `within`. `tall`: so many times their usual size. */
export function plantLedges(p: Place, within?: Box, fits: (x: number, y: number) => boolean = () => true, tall = 1): Uproot {
  const { field, terrain, rnd } = p;
  const { left, right, bottom } = within ?? { ...terrain.world, left: terrain.world.left + 3, right: terrain.world.right - 3 };
  const top = Math.min(highestWater(terrain) - 2, terrain.world.top, within?.top ?? Infinity);
  const beds = p.biome.plants.map((kind) => ({ kind, spots: [] as Spot[], lit: [] as (Lamp | undefined)[] }));
  // Where vents keep you alive, nothing may hide them.
  const byVent = (x: number, y: number): boolean => terrain.cold !== undefined && (terrain.vents ?? []).some(([vx, vy]) => Math.abs(vx - x) < 2.2 && Math.abs(vy - y) < 6);
  const bare = (x: number, y: number): boolean => (terrain.bare ?? []).some(([bx, by]) => Math.abs(bx - x) < BARE && Math.abs(by - y) < 5);
  let n = 0;
  for (let x = left; x < right; x += 0.75 * tall) {
    for (let y = bottom + 1; y < top; y += 0.2) {
      if (field.solid(x, y) >= 0 || field.solid(x, y + 0.2) < 0 || !fits(x, y + 0.8)) continue;
      const room = field.solid(x, y + 1.1);
      const steep = Math.abs(field.solid(x + 0.4, y + 0.1) - field.solid(x - 0.4, y + 0.1)) >= 0.62;
      if (room <= 0.6 || steep || byVent(x, y) || bare(x, y) || rnd() > (field.daylight(x, y + 0.5) < 0.25 ? 0.4 : 0.66)) continue;
      const { kind, spots, lit } = beds[Math.floor((Math.sin(x * 0.21) * 0.5 + 0.5 + rnd() * 0.9) * 2.1) % 4]!;
      const size = Math.min((1 + rnd() * 1.5) * tall, room * 1.1 + 0.4);
      const z = -4 + rnd() * 3;
      const px = x + (rnd() - 0.5) * 0.5;
      spots.push([px, y + 0.05 - 0.12 * size, z, size, (rnd() - 0.5) * 0.7]);
      const [color, up] = PLANT_LOOK[kind].light;
      lit.push(n++ % 4 ? undefined : p.lamp(px, y + up * size, z + 0.9, color, 1.7 + size * 0.4, 1.3 + size * 0.5));
    }
  }
  const grown = beds.map((b) => ({ ...b, mesh: scatter(p.group, relief(...PLANT_LOOK[b.kind].shape), plantMaterial(b.kind, { value: PLANT_LOOK[b.kind].glow }), b.spots) }));
  return (x, y, r) => {
    for (const { spots, lit, mesh } of grown) {
      spots.forEach(([sx, sy, , size], i) => {
        // Its foot stands a little in the rock.
        if (!mesh || Math.hypot(sx - x, sy - y) > r + 1 || field.solid(sx, sy + 0.12 * size - 0.3) < 0.1) return;
        mesh.setMatrixAt(i, GONE);
        mesh.instanceMatrix.needsUpdate = true;
        const l = lit[i];
        if (l) l.power = l.halo = 0;
      });
    }
  };
}

export const plantMaterial = (k: Plant, glow: { value: number }): THREE.Material =>
  seaMaterial({ map: tex(k), normals: tex(`${k}_n`), kind: 'relief', cut: true, sway: PLANT_LOOK[k].sway ?? 0, wet: 0.25, thin: PLANT_LOOK[k].sway ? 1 : 0.35, glow });

/** Jellyfish in the open water, spread out. */
export function placeJellies(p: Place): Jelly[] {
  const { left, right, bottom, top } = p.terrain.world;
  const out: Jelly[] = [];
  const want = Math.round((right - left) / 13);
  for (let i = 0; i < 600 && out.length < want; i++) {
    const x = left + p.rnd() * (right - left);
    const y = bottom + p.rnd() * (Math.min(top, p.terrain.surface - 2.5) - bottom);
    if (p.field.solid(x, y) < 2.2 || p.terrain.springs?.some((s) => Math.abs(s.x - x) < s.half + 2) || out.some((j) => Math.hypot(j.x - x, j.y - y) < 8)) continue;
    const z = -3 - p.rnd() * 1.2;
    const s = 0.6 + p.rnd() * 0.7;
    out.push({ x, y, z, s, lamp: p.lamp(x, y, z, p.biome.light.jellies[out.length % 4]!, 1.6, s * 2.6, { shine: 0.55 }) });
  }
  return out;
}

export function shaftsFor(p: Place): readonly (readonly [number, number, number, string])[] {
  const out: [number, number, number, string][] = [];
  const { left, right } = p.terrain.world;
  for (let x = left + 6; x < right - 5; x += 10 + p.rnd() * 5) {
    if (p.field.uncut(x, p.terrain.surface - 1.5) > 1) out.push([x, -8 + p.rnd() * 2, 4 + p.rnd() * 5, p.biome.light.shafts[out.length % 4]!]);
  }
  return out;
}

interface Vent { readonly x: number; readonly y: number; readonly lamp: Lamp }
function placeVents(p: Place): Vent[] {
  const cold = p.terrain.cold !== undefined;
  const vents = (p.terrain.vents ?? []).map(([x, y]) => {
    let at = y;
    while (p.field.solid(x, at) < 0 && at < y + 12) at += 0.1;
    if (at === y) at = floorBelow(p.field, x, y);
    return { x, y: at, lamp: p.lamp(x, at + (cold ? 1.6 : 0.9), 0.2, '#ff7a1f', 2.2, cold ? 5 : 2.2) };
  });
  const rocks = seaMaterial({ map: tex(p.biome.rock.side), scale: 0.3, tint: p.biome.rock.tint });
  scatter(p.group, shape('rocks').clone(), rocks, vents.map((v) => [v.x, v.y - 0.1, -0.7, cold ? 0.8 : 0.45, 1] as const));
  return vents;
}

export function disposeGroup(group: THREE.Group): void {
  group.removeFromParent();
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
    (o.geometry as THREE.BufferGeometry).dispose();
    for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}

type Rgb = readonly [number, number, number];
/** Hands the biome's colours and far picture to every shader. Between two regions, `k` says how far you are into the next. */
export function paint({ light, backdrop }: Biome, next?: Biome, k = 0): void {
  const to = next?.light ?? light;
  const mix = (v: { value: THREE.Vector3 }, [r, g, b]: Rgb, [r2, g2, b2]: Rgb): void => void v.value.set(r + (r2 - r) * k, g + (g2 - g) * k, b + (b2 - b) * k);
  shared.uFog.value.set(light.fog).lerp(FOG.set(to.fog), k);
  mix(shared.uSunC, light.sun, to.sun);
  mix(shared.uLow, light.low, to.low);
  mix(shared.uHigh, light.high, to.high);
  mix(shared.uFade, light.fade, to.fade);
  mix(shared.uUnderA, light.under[0], to.under[0]);
  mix(shared.uUnderB, light.under[1], to.under[1]);
  mix(shared.uUnderC, light.under[2], to.under[2]);
  mix(shared.uOver, light.over, to.over);
  shared.uBack.value = tex(backdrop);
  shared.uNext.value = tex((next ?? { backdrop }).backdrop);
  shared.uNextK.value = next ? k : 0;
}
const FOG = new THREE.Color();

/** A sea too big to be made at once. It brings its own rock, plants and jellyfish, a piece at a time. */
export interface Streamed {
  readonly field: Field;
  /** The biome you are in now. */
  readonly biome: Biome;
  /** The place is ready to be filled. `lamps` are all lights in it: a piece that goes takes its own away. */
  fill(place: Place, lamps: Lamp[]): void;
  step(dt: number, t: number, x: number): void;
  open(secret: number): void;
  dispose(): void;
}

export function createPlace(stage: Stage, terrain: Terrain, seed: number, mayBreak = false, stream?: Streamed): Place {
  const group = new THREE.Group();
  const field = stream?.field ?? makeField(terrain);
  const biome = stream?.biome ?? biomeOf(terrain.biome);
  const breaks = mayBreak && biome.giant.bores === true;
  paint(biome);
  const rnd = seeded(seed * 7919 + 11);
  const lamps: Lamp[] = [];
  const light = makeLight(terrain, field);
  const day = terrain.day ?? 1;
  const plankton = makePlankton(group, 620, rnd, biome.light.plankton);
  const sparks = makeSparks(group, 520, plankton);
  const ring = makeRing(group);
  const unfit = stage.onFit((px) => (plankton.uPx.value = px));
  const lamp: Place['lamp'] = (x, y, z, color, power, halo, look = {}) => {
    const l: Lamp = { p: new THREE.Vector3(x, y, z), color: new THREE.Color(color), power, halo, ...look };
    lamps.push(l);
    if (lamps.length > MAX_LAMPS) throw new Error('Too many lamps in one place');
    return l;
  };
  const burst: Place['burst'] = (x, y, color, count, speed, size = 1) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28;
      const v = speed * (0.3 + Math.random());
      sparks.add(x, y, 0.5, Math.cos(a) * v, Math.sin(a) * v, i % 4 ? color : '#ffffff', (0.12 + Math.random() * 0.2) * size, 0.5 + Math.random() * 0.9);
    }
  };
  shared.uSurf.value = 999;
  const sky = terrain.sky ? makeSky(group, terrain) : undefined;
  const splash: Place['splash'] = (x, power) => {
    sky?.splash(x, 0.35 * power);
    for (let i = 0; i < 26 + 34 * power; i++) {
      const side = Math.random() * 2 - 1;
      const up = (3 + Math.random() * 8) * (1 - Math.abs(side) * 0.45) * power;
      sparks.add(x + side * 0.7 * power, terrain.surface, 0.4, side * 5 * power, up, DROPS[i % 3]!, 0.09 + Math.random() * 0.17, 0.7 + Math.random() * 0.6, -13);
    }
  };
  const ice = terrain.ice ? makeIce(group, chunksOf(terrain.ice), terrain.surface, biome.rock) : undefined;
  const vents: Point[] = [];
  const place: Place = { ...(ice ? { ice } : {}), vents, group, field, terrain, get biome() { return stream?.biome ?? biome; }, rnd, day, lamp, night: (k) => sky?.night(k), douse: (gone) => void lamps.splice(0, lamps.length, ...lamps.filter((l) => !gone.has(l))), spark: sparks.add, burst, ring: ring.show, splash, dig: () => false, openSecret: () => undefined, holes: 0, strike: () => sky?.strike(), update: () => undefined, dispose: () => undefined };
  const rock = stream ? undefined : makeRock(group, terrain, field, biome.rock, breaks || (terrain.secrets?.length ?? 0) > 0);
  const surface = terrain.surface < terrain.world.top ? makeSurface(group, terrain) : undefined;
  if (surface && !stream) makeShafts(group, shaftsFor(place));
  const uproot = stream ? () => undefined : plantLedges(place);
  if (breaks) {
    place.dig = (x, y, r) => {
      if (!field.dig(x, y, r)) return false;
      rock?.dug(x, y, r);
      uproot(x, y, r);
      place.holes++;
      place.onDig?.(x, r);
      return true;
    };
  }
  place.openSecret = (i) => {
    if (stream) return stream.open(i);
    const at = field.open(i);
    if (!at) return;
    const { x, y, reach } = at;
    rock?.dug(x, y, reach);
    uproot(x, y, reach);
    plantLedges(place, { left: x - reach, right: x + reach, bottom: y - reach, top: y + reach }, (px, py) => field.secretAt(px, py) === i);
    place.holes++;
    place.onDig?.(x, reach);
  };
  const hot = placeVents(place);
  vents.push(...hot.map((v): Point => [v.x, v.y]));
  const moveJellies = stream ? undefined : makeJellies(group, placeJellies(place));
  const moveHalos = makeHalos(group, MAX_LAMPS);
  stage.scene.add(group);
  stream?.fill(place, lamps);

  place.update = (dt, t, x, y) => {
    shared.uTime.value = t;
    shared.uDay.value += (place.day - shared.uDay.value) * Math.min(1, dt * 2 + 0.001);
    for (const v of hot) {
      v.lamp.power = (terrain.cold === undefined ? 2 : 4.5) + Math.sin(t * 9 + v.x) * 0.3;
      if (Math.hypot(v.x - x, v.y - y) > 17 || Math.random() > dt * (terrain.cold === undefined ? 16 : 50)) continue;
      const warm = Math.random() < 0.6 ? '#ff7a1f' : '#ffd060';
      sparks.add(v.x + Math.random() * 0.36 - 0.18, v.y + 0.4, -0.4, Math.random() * 0.5 - 0.25, 1 + Math.random(), warm, 0.07 + Math.random() * 0.13, 1.4 + Math.random() * 1.6, 0.9);
    }
    // The level can raise its water while you play.
    if (surface) surface.position.y = terrain.surface;
    if (sky) shared.uSurf.value = terrain.surface;
    sky?.update(dt, stage.camera.position);
    ice?.step(dt);
    rock?.step();
    moveJellies?.(t);
    stream?.step(dt, t, x);
    sparks.step(dt);
    ring.step(dt);
    plankton.uPush.value.set(x, y, 0);
    useLamps(lamps, stage.camera.position.x, stage.camera.position.y);
    moveHalos(lamps);
  };
  place.dispose = () => {
    unfit();
    stream?.dispose();
    light.dispose();
    disposeGroup(group);
  };
  shared.uDay.value = day;
  return place;
}
