/** The puzzles of the doors on screen: lamps and the light between the friends, the painted wall with its shells, and the shy little ones with their coral. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { tex } from '../engine/assets';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { shared } from '../engine/sea';
import { makeSeep, makePearl } from '../engine/things';
import type { Point } from '../levels/types';
import { makeCoralHome } from '../play/coral';
import { setLamp, type World } from '../play/world';
import { HOME_WIDE } from './herd';
import type { CoopLevel } from './levels';
import { lightWay, type Shiner, type Spot } from './light';
import { PASS } from './locks';
import type { TeamView } from './team';
import { LOOKS, pictureOf, TONES } from './wall';

export const SUN = '#ffe9a0';
const MINT = '#7dffd9';
const FRY = 0.26;
/** Pictures in a row on the wall. */
const APART = 1.15;
const WALL_AGAIN = 7;
const NTH = ['first', 'second', 'third', 'fourth'] as const;
/** Beams there can be at once: one for each friend and one to the far lamp. */
export const BEAMS = 7;

export interface PuzzleScene {
  hear(v: TeamView, was: TeamView | null): void;
  /** `crew`: everybody who is free, you too. */
  step(dt: number, t: number, crew: readonly Shiner[], now: TeamView | null): void;
  marks(now: TeamView | null): readonly { readonly at: Point; readonly color: string }[];
}

export function makeBeam(parent: THREE.Object3D): { lay(a: Spot, b: Spot, bright: number): void; hide(): void } {
  const power = { value: 1 };
  const long = { value: 1 };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uC: { value: new THREE.Color(SUN) }, uPower: power, uLong: long },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uC; uniform float uTime,uPower,uLong; varying vec2 vU; void main(){
        float y=abs(vU.y-.5)*2.; float run=.7+.3*sin(vU.x*uLong*2.2-uTime*9.); float core=exp(-y*y*90.), glow=exp(-y*y*7.)*(1.-y);
        gl_FragColor=vec4((mix(uC,vec3(1.),.5)*core*.5+uC*glow*.42*run)*uPower,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    }),
  );
  m.renderOrder = 5;
  m.visible = false;
  parent.add(m);
  return {
    lay(a, b, bright) {
      m.visible = true;
      long.value = Math.hypot(b.x - a.x, b.y - a.y);
      // Behind the fish, so one in the light is still seen.
      m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, -0.6);
      m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      m.scale.set(long.value, 1.5, 1);
      power.value = bright;
    },
    hide: () => void (m.visible = false),
  };
}

/** Rock, doors and crystals that are still there on this screen. */
export const solidIn = (w: World) => (x: number, y: number): number => w.doors.reduce((d, c) => (c.broken ? d : Math.min(d, Math.hypot(x - c.x, y - c.y) - c.r)), w.place.field.solid(x, y));
/** A slab of old stone with a mosaic let into it. */
function makeTablet(x: number, y: number, wide: number, high: number): THREE.Group {
  const plate = (w: number, h: number, rough: number, map: 'rock' | 'mosaic', color: string, scale: number, z: number): THREE.Mesh => {
    const edge = Array.from({ length: 44 }, (_, i) => {
      const a = (i / 44) * Math.PI * 2;
      // Round at the corners, and chipped here and there.
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const chip = 1 - rough * (0.5 + 0.5 * Math.sin(i * 2.3 + x) * Math.cos(i * 5.1));
      return new THREE.Vector2(Math.sign(c) * Math.abs(c) ** 0.35 * (w / 2) * chip, Math.sign(s) * Math.abs(s) ** 0.35 * (h / 2) * chip);
    });
    const shape = new THREE.ShapeGeometry(new THREE.Shape(edge));
    const uv = shape.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * scale + 0.5, uv.getY(i) * scale + 0.5);
    const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: tex(map), color }));
    m.position.z = z;
    return m;
  };
  const all = new THREE.Group();
  all.add(plate(wide + 1.5, high + 1.4, 0.16, 'rock', '#7d86c8', 0.22, -1.3), plate(wide + 0.25, high + 0.2, 0.03, 'rock', '#1b1f4a', 0.22, -1.25), plate(wide, high, 0.02, 'mosaic', '#8fa2f0', 0.3, -1.2));
  all.position.set(x, y, 0);
  return all;
}

export function makePuzzleScene(w: World, level: CoopLevel): PuzzleScene {
  const { place, you } = w;
  const { group } = place;
  const gates = level.gates ?? [];
  const lampAt = ([x, y]: Point, color: string, power: number, halo: number): Lamp => place.lamp(x, y, 0.8, color, power, halo, { shine: 0.6, behind: 1.5 });
  const far = ([x, y]: Point): number => Math.hypot(you.root.position.x - x, you.root.position.y - y) - you.size;
  const solid = solidIn(w);

  const lights = gates.flatMap(({ light }, door) => {
    if (!light) return [];
    const spots = [light.from, light.to].map((at) => ({ at, ring: makeSeep(group, at[0], at[1], 0.95, SUN), orb: makePearl(group, at[0], at[1], 0.5, SUN), lamp: lampAt(at, SUN, 3, 3) }));
    return [{ door, from: spots[0]!, to: spots[1]!, beams: Array.from({ length: BEAMS }, () => makeBeam(group)), links: 0 }];
  });
  const walls = gates.flatMap(({ wall }, door) => {
    if (!wall) return [];
    const n = wall.shells.length;
    const spots = wall.also ? [wall.at, wall.also] : [wall.at];
    return [{
      door, told: '', key: '', read: new Set<number>(),
      pictures: spots.map(([x, y], half) => {
        group.add(makeTablet(x, y, n * APART + 0.9, 2));
        lampAt([x, y], '#a9c4ff', 2, 2.6);
        return { at: [x, y] as Point, shows: (k: number): boolean => spots.length < 2 || pictureOf(k) === half, orbs: wall.shells.map((_, k) => makePearl(group, x + (k - (n - 1) / 2) * APART, y, 0.24 + (n - k) * 0.055, '#ffffff')) };
      }),
      shells: wall.shells.map((at, i) => ({ at, ring: makeSeep(group, at[0], at[1], 0.95, TONES[i]!.color), orb: makePearl(group, at[0], at[1], 0.5, TONES[i]!.color), lamp: lampAt(at, TONES[i]!.color, 2, 2.4) })),
    }];
  });
  let first = 0;
  const herds = gates.flatMap(({ herd }, door) => {
    if (!herd) return [];
    const fry = Array.from({ length: herd.count }, (): Fish => {
      const fish = makeFish(group, place.biome.player, place.biome.player, FRY);
      fish.root.position.set(herd.at[0], herd.at[1], 0);
      fish.base = 2.2;
      fish.lamp = place.lamp(herd.at[0], herd.at[1], 1, herd.follows ? '#ffd76a' : '#9ffcff', herd.follows ? 2.4 : 1.3, herd.follows ? 2.2 : 1.6, { shine: 0.8, behind: 1.6 });
      return fish;
    });
    const from = first;
    first += herd.count;
    return [{ door, from, fry, led: false, follows: herd.follows === true, home: herd.home, coral: makeCoralHome(place, herd.home), ring: makeSeep(group, herd.home[0], herd.home[1], HOME_WIDE, MINT) }];
  });
  let sayIn = 0;

  function hearWall({ door, shells }: (typeof walls)[number], v: TeamView, was: TeamView): void {
    const [at, had] = [v.puzzles[door]!.at, was.puzzles[door]!.at];
    if (at <= had) return;
    const s = shells[v.puzzles[door]!.order[at - 1] ?? -1];
    if (s) place.burst(s.at[0], s.at[1], TONES[shells.indexOf(s)]!.color, 60, 6, 1.2);
    sound.play('pearl', { pitch: 0.9 + at * 0.14 });
  }
  function hearHerd({ door, home, fry, coral, follows }: (typeof herds)[number], v: TeamView, was: TeamView): void {
    const [at, had] = [v.puzzles[door]!.at, was.puzzles[door]!.at];
    coral.full.value = at / fry.length;
    if (at <= had) return;
    place.burst(home[0], home[1], MINT, 60, 6);
    sound.play('fry', { pitch: 1.2 });
    w.say(at === fry.length ? `All the ${follows ? 'glowflies' : 'little ones'} are home!` : `One is home! ${fry.length - at} to go.`, 2.5);
  }
  function stepLight(l: (typeof lights)[number], dt: number, t: number, crew: readonly Shiner[], now: TeamView | null): void {
    const open = (now?.gates[l.door] ?? 0) > 0;
    const filled = now?.puzzles[l.door]?.at ?? 0;
    const spot = ([x, y]: Point): Spot => ({ x, y });
    const way = open ? { links: [], done: true } : lightWay(solid, spot(l.from.at), spot(l.to.at), crew.filter((c) => c.y < level.surface));
    l.beams.forEach((b, i) => (way.links[i] ? b.lay(way.links[i].a, way.links[i].b, way.done ? 1.25 : 0.8) : b.hide()));
    if (way.links.length > l.links) sound.play('lantern', { pitch: 0.9 + way.links.length * 0.12 });
    l.links = way.links.length;
    l.from.ring.open.value = 0.5 + Math.sin(t * 3) * 0.08;
    l.to.ring.open.value += ((open ? 0.5 : filled * 0.5) - l.to.ring.open.value) * Math.min(1, dt * 6);
    l.to.orb.lit.value = open ? 1 : 0.15 + filled * 0.85;
    setLamp(l.to.lamp, 0.6 + (open ? 1 : filled) * 3, 1.6 + (open ? 1 : filled) * 2.4);
  }
  function stepWall(o: (typeof walls)[number], dt: number, t: number, crew: readonly Shiner[], now: TeamView | null): void {
    const { order = [], at = 0 } = now?.puzzles[o.door] ?? {};
    const open = (now?.gates[o.door] ?? 0) > 0;
    const split = o.pictures.length > 1;
    // Each picture tells of its own shells, for as long as somebody has seen it in this order.
    const key = order.join();
    if (key !== o.key) [o.key, o.read] = [key, new Set()];
    o.pictures.forEach(({ at: [x, y] }, half) => crew.some((c) => Math.hypot(c.x - x, c.y - y) < LOOKS + you.size) && o.read.add(half));
    const called = order.length && o.read.has(split ? pictureOf(at) : 0) ? order[at] : undefined;
    for (const { at: [x, y], shows, orbs } of o.pictures) orbs.forEach(({ mesh, lit }, k) => {
      // One of two pictures only shines for whoever is right at it.
      const read = !split || open || crew.some((c) => Math.hypot(c.x - x, c.y - y) < LOOKS + you.size);
      const tone = read && shows(k) ? TONES[order[k] ?? -1] : undefined;
      ((mesh.material as THREE.ShaderMaterial).uniforms['uC']!.value as THREE.Color).set(tone?.color ?? '#8090c0');
      lit.value += ((tone ? 1 : 0.1) - lit.value) * Math.min(1, dt * 5);
    });
    o.shells.forEach(({ orb, ring, lamp }, i) => {
      const sung = open || order.slice(0, at).includes(i);
      orb.lit.value += ((sung ? 1 : 0.4) - orb.lit.value) * Math.min(1, dt * 6);
      // While a friend looks at the picture, the next shell glows. Nobody has to say a colour.
      const next = !open && i === called;
      const beat = next ? 0.5 + Math.sin(t * 6) * 0.5 : 0;
      ring.open.value = sung ? 0.6 : 0.16 + beat * 0.6;
      if (next) orb.lit.value = 0.6 + beat * 0.4;
      setLamp(lamp, sung ? 3.6 : 1.6 + beat * 4, sung ? 3.4 : 2 + beat * 3);
    });
    if (open) return;
    const mine = o.pictures.find((p) => far(p.at) < LOOKS);
    const names = mine ? order.flatMap((i, k) => (mine.shows(k) ? [split ? `${NTH[k]} ${TONES[i]!.name}` : TONES[i]!.name] : [])).join(split ? ' and ' : ', then ') : '';
    if (names && (sayIn <= 0 || names !== o.told)) {
      o.told = names;
      sayIn = WALL_AGAIN;
      w.say(split ? `This half shows ${names}. Those shells glow for your friends!` : `The wall shows ${names}. Stay, and the next shell glows for your friends!`, 5);
    } else if (!order.length && sayIn <= 0 && o.shells.some((s) => far(s.at) < 1)) {
      sayIn = WALL_AGAIN;
      w.say('The shells only listen while a friend looks at a painted wall.', 3.5);
    }
  }
  function stepHerd(o: (typeof herds)[number], dt: number, t: number, now: TeamView | null): void {
    o.coral.step(dt, t);
    o.ring.open.value = 0.3;
    if (o.follows && !o.led && o.fry.some((_, i) => Math.hypot(now?.fry[o.from + i]?.vx ?? 0, now?.fry[o.from + i]?.vy ?? 0) > 2)) {
      o.led = true;
      w.say('The glowflies follow the lantern! They wait where it is dark, and will not go near a hunter.', 5);
    }
    o.fry.forEach((f, i) => {
      const at = now?.fry[o.from + i];
      if (!at) return;
      const p = f.root.position;
      const ease = Math.min(1, dt * 9);
      p.x += (at.x + at.vx * 0.12 - p.x) * ease;
      p.y += (at.y + at.vy * 0.12 - p.y) * ease;
      f.v.set(at.vx, at.vy);
      if (Math.abs(at.vx) > 0.4) f.dir = Math.sign(at.vx);
      pose(f, dt);
    });
  }
  return {
    hear(v, was) {
      if (!was) return;
      for (const o of walls) hearWall(o, v, was);
      for (const o of herds) hearHerd(o, v, was);
    },
    step(dt, t, crew, now) {
      sayIn -= dt;
      for (const o of lights) stepLight(o, dt, t, crew, now);
      for (const o of walls) stepWall(o, dt, t, crew, now);
      for (const o of herds) stepHerd(o, dt, t, now);
    },
    marks(now) {
      const shut = (door: number): boolean => (now?.gates[door] ?? 0) < PASS;
      return [
        ...lights.filter((o) => shut(o.door)).flatMap((o) => [o.from.at, o.to.at].map((at) => ({ at, color: SUN }))),
        ...walls.filter((o) => shut(o.door)).flatMap((o) => [...o.pictures.map(({ at }) => ({ at, color: '#a9c4ff' })), ...o.shells.map(({ at }, i) => ({ at, color: TONES[i]!.color }))]),
        ...herds.filter((o) => shut(o.door)).flatMap((o) => [{ at: o.home, color: MINT }, ...o.fry.filter((_, i) => !now?.fry[o.from + i]?.home).map((f) => ({ at: [f.root.position.x, f.root.position.y] as Point, color: '#9ffcff' }))]),
      ];
    },
  };
}
