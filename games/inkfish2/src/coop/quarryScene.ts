/** What a team hunts for, on screen: darts, flying animals that come down to eat, and thornfish with the snap flowers that catch them. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { dyed, tex } from '../engine/assets';
import { makeFish, pose, type Fish } from '../engine/fish';
import { relief } from '../engine/place';
import { seaMaterial } from '../engine/sea';
import { floorBelow } from '../levels/field';
import type { Point } from '../levels/types';
import { makeTrack } from '../party/motion';
import { crunch, pullIn, relish } from '../play/food';
import { makeWings } from '../play/wings';
import { setLamp, type World } from '../play/world';
import type { TeamHint } from './hint';
import { IN_THE_WAY } from './hiders';
import { FULL_MOUTH } from './shoal';
import { QUARRY_SIZE, SHALLOW, type FlowerMood, type QuarryAt, type QuarryDef, type QuarryKind } from './quarry';
import type { Mark } from './scene';
import { makeShoal, makeSponge } from './shoalScene';
import type { TeamView } from './team';

export const QUARRY_PICTURES: Readonly<Record<QuarryKind, readonly string[]>> = { dart: ['blush', 'blush_n'], bird: [], thorn: ['flurry', 'flurry_n', 'snapopen', 'snapopen_n', 'snapshut', 'snapshut_n'], shoal: ['blush', 'blush_n'], hider: ['flurry', 'flurry_n', 'pitcher', 'pitcher_n'] };
const SILVER = '#9fd6ff';
const SPINY = '#ffb13a';
const PALE = '#8affd8';
const RED = '#ff3f6a';
/** What happens this near is said, and signs come up for what you can see. */
const NEAR = 22;
const IN_SIGHT = 14;
const AT_IT = 7;
const QUIET = 7;

interface Runner { readonly fish: Fish; readonly track: ReturnType<typeof makeTrack>; by: Fish | undefined; done: boolean }
export interface Seen { /** Takes its place on screen. */ step(dt: number, t: number, show: number): void; /** Somebody got it. */ caught(by: Fish): void; readonly p: THREE.Vector3; push(t: number, at: QuarryAt): void }
export interface QuarryScene {
  hear(v: TeamView, was: TeamView | null, t: number): void;
  step(dt: number, t: number, show: number, crew: readonly { readonly id: number; readonly fish: Fish }[]): void;
  hints(): readonly TeamHint[];
  marks(): readonly Mark[];
}

const SPINES = 46;
/** Spines all round the body, pointing out and a little back. */
function makeSpines(): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.95, 5).translate(0, 0.44, 0), new THREE.MeshLambertMaterial({ color: '#ffe9c0', emissive: '#6a3a10' }), SPINES);
  const at = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < SPINES; i++) {
    const h = 1 - (2 * (i + 0.5)) / SPINES;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - h * h);
    const [x, y, z] = [h, r * Math.cos(a), r * Math.sin(a)];
    at.position.set(x * 0.95 + 0.1, y * 0.62, z * 0.3);
    at.quaternion.setFromUnitVectors(up, new THREE.Vector3(x * 0.5 - 0.35, y, z * 1.2).normalize());
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
  }
  return mesh;
}

/** The mouth is this high on the picture of a flower, and the flower grows so that it stands on the seabed. */
const MOUTH = 0.61;
/** Seconds of the snap itself. */
const SNAP = 0.14;
function makeFlower(w: World, [x, y]: Point) {
  const { place } = w;
  const foot = floorBelow(place.field, x, y) - 0.15;
  const tall = Math.max(4.2, Math.min(6.2, (y - foot) / MOUTH));
  const glow = { value: 0.5 };
  const look = (name: string, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(relief(1, 0.3), seaMaterial({ map: tex(name), normals: tex(`${name}_n`), kind: 'relief', cut: true, sway: 0, wet: 0.5, thin: 0.3, glow }));
    mesh.position.set(x, y - tall * MOUTH, z);
    place.group.add(mesh);
    return mesh;
  };
  const [open, shut] = [look('snapopen', -1.1), look('snapshut', 0.3)];
  const lamp = place.lamp(x, y, 1, RED, 1.6, 2, { shine: 0.5, behind: 1.5 });
  let k = 0;
  return {
    x, y,
    step(dt: number, t: number, mood: FlowerMood): void {
      k = Math.max(0, Math.min(1, k + (mood === 'open' ? -dt / 0.8 : dt / SNAP)));
      // The lobes fold up until they meet, and from there on the shut picture takes over.
      open.visible = k < 0.6;
      shut.visible = !open.visible;
      const breath = 1 + Math.sin(t * 1.4 + x) * 0.015;
      open.scale.set(tall * (1 - k * 0.8) * breath, tall, tall);
      // It chews on what it has.
      const chew = mood === 'fish' ? Math.sin(t * 9) * 0.05 : 0;
      shut.scale.set(tall * (1 + chew), tall * (1 - chew * 0.6), tall);
      glow.value = mood === 'fish' ? 1 + Math.sin(t * 6) * 0.3 : 0.5;
      lamp.color.set(mood === 'fish' ? SPINY : RED);
      setLamp(lamp, mood === 'shut' ? 0.8 : mood === 'fish' ? 3.4 : 1.6, mood === 'fish' ? 3.4 : 2);
    },
  };
}

export function makeQuarryScene(w: World, { kind, at, flowers = [], holes = [] }: QuarryDef, me: number): QuarryScene {
  const { place, you } = w;
  const { group, biome } = place;
  const size = QUARRY_SIZE[kind];
  const color = kind === 'hider' ? PALE : kind === 'dart' || kind === 'shoal' ? SILVER : kind === 'thorn' ? SPINY : biome.flyer.color;

  function swimmer(i: number): Seen {
    const shape = kind === 'dart' ? 'blush' : 'flurry';
    const fish = makeFish(group, shape, dyed(shape, color), size, color);
    // A dart is long and slim, a thornfish round and full of spines.
    if (kind === 'dart') fish.inner.scale.set(1.3, 0.68, 0.8);
    else if (kind === 'thorn') fish.inner.add(makeSpines());
    fish.lamp = place.lamp(at[i]![0], at[i]![1], 0.9, color, 1.5, 1.6, { shine: 0.5, behind: 1.8 });
    const one: Runner = { fish, track: makeTrack(), by: undefined, done: false };
    return {
      p: fish.root.position,
      push: (t, q) => void (one.done || one.track.push(t, q)),
      caught(by) {
        if (one.done || fish.caught !== null) return;
        fish.caught = 0;
        fish.from.copy(fish.root.position);
        one.by = by;
      },
      step(dt, _t, show) {
        if (one.done) return;
        if (fish.caught !== null) {
          if (!pullIn(one.by!, fish, dt)) return pose(fish, dt);
          one.done = true;
          fish.root.visible = false;
          setLamp(fish.lamp!, 0, 0);
          return one.by === you ? relish(w, color, true) : crunch({ place }, one.by!, color, true);
        }
        const q = one.track.at(show);
        // In a sponge nobody sees it.
        fish.root.visible = q !== undefined && now?.all[i]?.mood !== 'hid';
        setLamp(fish.lamp!, fish.root.visible ? 1.5 : 0, fish.root.visible ? 1.6 : 0);
        if (!q) return;
        fish.root.position.set(q.x, q.y, 0);
        fish.v.set(q.vx, q.vy);
        if (Math.abs(q.vx) > 0.2) fish.dir = Math.sign(q.vx);
        pose(fish, dt);
      },
    };
  }
  function flier(i: number): Seen {
    const look = biome.flyer;
    const wings = makeWings(group, look.picture, look.bank);
    const lamp = place.lamp(at[i]![0], at[i]![1], 0.3, color, 1.6, 1.6, { shine: 0.5, behind: 1 });
    const wide = size * look.wide * 1.7;
    const track = makeTrack();
    let [dir, tilt, done] = [1, 0, false];
    return {
      p: wings.root.position,
      push: (t, q) => void (done || track.push(t, q)),
      caught(by) {
        if (done) return;
        done = true;
        wings.root.visible = false;
        setLamp(lamp, 0, 0);
        const { x, y } = wings.root.position;
        place.burst(x, y, color, 90, 7, 1.5);
        place.splash(x, 1);
        if (by === you) relish(w, color, true);
        else crunch({ place }, by, color, true);
      },
      step(dt, _t, show) {
        const q = done ? undefined : track.at(show);
        wings.root.visible = q !== undefined;
        if (!q) return;
        if (Math.abs(q.vx) > 0.2) dir = Math.sign(q.vx);
        const steep = Math.atan2(q.vy, Math.abs(q.vx) + 2) * 0.8;
        tilt += (steep - tilt) * Math.min(1, dt * 7);
        // It beats hard on its way up, and holds its wings still in a dive.
        wings.beat(dt * (q.vy > 1 ? 13 : q.vy < -3 ? 1.5 : 6));
        wings.root.position.set(q.x, q.y, 0);
        wings.root.rotation.z = tilt * dir;
        wings.root.scale.set(wide * dir, wide, wide);
        lamp.p.set(q.x, q.y, 0.3);
      },
    };
  }
  const shoals = kind === 'shoal' ? at.map((p) => makeShoal(w, p, color)) : [];
  const all: readonly Seen[] = kind === 'shoal' ? shoals : at.map((_, i) => (kind === 'bird' ? flier(i) : swimmer(i)));
  const sponges = holes.map((h) => makeSponge(w, h));
  const beds = flowers.map((f) => makeFlower(w, f));
  let now: TeamView['quarry'] = null;
  let crew: readonly { readonly id: number; readonly fish: Fish }[] = [];
  let said = { late: 0 };
  /** Seconds your mouth is still full. */
  let fullFor = 0;
  const far = (q: { readonly x: number; readonly y: number }): number => Math.hypot(you.root.position.x - q.x, you.root.position.y - q.y);
  const nearestTo = (p: THREE.Vector3): { readonly id: number; readonly fish: Fish } | undefined => [...crew].sort((a, b) => a.fish.root.position.distanceTo(p) - b.fish.root.position.distanceTo(p))[0];
  const sign = (x: number, y: number, text: string): TeamHint => ({ x, y, text, taken: false, yours: false, bare: true });
  const say = (text: string, seconds = 3): void => {
    if (said.late > 0) return;
    said = { ...said, late: QUIET };
    w.say(text, seconds);
  };

  function changed(i: number, q: QuarryAt, had: QuarryAt, left: number): void {
    const near = far(q) < NEAR;
    if (q.mood === 'caught') {
      const by = nearestTo(all[i]!.p);
      all[i]!.caught(by?.fish ?? you);
      sound.play(left ? 'grow' : 'win');
      return w.say(left ? `${by?.id === me ? 'You caught it' : 'Caught'}! ${left} to go.` : 'That was the last one. What a team!', left ? 3 : 4);
    }
    if (!near) return;
    if (kind === 'shoal') return q.mood === 'torn' ? say('They are packed tight under the surface! One of you stays below, the other eats.', 3) : undefined;
    if (kind === 'hider' && q.mood === 'hid') return say('It hides in the sponge. Scare it out, with a friend at the other one!', 3);
    if (kind === 'hider' && q.mood === 'torn') return say('Both sponges are taken. It has nowhere to go: now!', 2);
    if (q.mood === 'torn') return say('It does not know where to go. Now!', 2);
    if (q.mood === 'dives') return void sound.play('dash', { pitch: 0.7, gain: 0.5 });
    if (q.mood === 'sits') {
      place.splash(q.x, 1);
      return say('It sits and eats. Get it from behind!', 2.5);
    }
    if (q.mood === 'held') return say('The flower has it! Now eat it out.', 3);
    if (had.mood === 'held') return say('It got away. Drive it in again!', 3);
    if (had.mood === 'sits' || had.mood === 'dives') say('Gone! It sees whoever comes from the front.', 3);
  }
  /** A bite out of a shoal. */
  function bitten(i: number): void {
    const by = nearestTo(all[i]!.p);
    shoals[i]!.bitten(by?.fish ?? you);
    if (by?.id !== me) return;
    fullFor = FULL_MOUTH;
    say('What a mouthful! Now you stay below, and your friend eats.', 2.5);
  }
  function snapped(i: number, mood: FlowerMood): void {
    const f = beds[i]!;
    if (mood === 'open' || far(f) > NEAR) return;
    sound.play('chomp');
    place.burst(f.x, f.y, RED, 50, 6, 1.2);
    w.kick = Math.max(w.kick, far(f) < AT_IT ? 0.2 : 0.06);
  }
  type Here = { readonly i: number; readonly mood: QuarryAt['mood']; readonly x: number; readonly y: number };
  /** The one who should be below hears so, and the others that they may eat. */
  function shoalSign({ mood, x, y }: Here): TeamHint {
    if (mood !== 'torn') return sign(x, y, 'Drive them up from below!');
    const below = [...crew].filter((c) => c.fish.root.position.y < y - 1).sort((a, b) => Math.abs(a.fish.root.position.x - x) - Math.abs(b.fish.root.position.x - x))[0];
    if (fullFor > 0 || (below?.id === me && crew.length > 1)) return sign(x, y - 4, 'Stay below them!');
    return sign(x, y, 'Eat!');
  }
  /** One sign at each of its sponges that nobody is at. */
  function hiderSigns({ i, mood, x, y }: Here): readonly TeamHint[] {
    if (mood === 'torn') return [sign(x, y, 'Now!')];
    const own = [sponges[i * 2]!, sponges[i * 2 + 1]!];
    const free = own.filter((s) => !crew.some((c) => Math.hypot(c.fish.root.position.x - s.x, c.fish.root.position.y - s.y) < IN_THE_WAY));
    if (mood === 'hid' && free.length === 2) return [sign(x, y, 'It is in here!')];
    return free.length === 1 ? [sign(free[0]!.x, free[0]!.y, far(free[0]!) < far(own.find((s) => s !== free[0])!) ? 'Block this one!' : 'A friend must be here')] : free.slice(0, 1).map((s) => sign(s.x, s.y, 'One at each sponge!'));
  }
  return {
    hear(v, was, t) {
      now = v.quarry;
      if (!now) return;
      const left = now.all.filter((q) => q.mood !== 'caught').length;
      now.all.forEach((q, i) => {
        if (q.mood !== 'caught') all[i]?.push(t, q);
        const had = was?.quarry?.all[i];
        if (had && had.mood !== q.mood) changed(i, q, had, left);
        if (had && had.share > q.share && q.mood !== 'caught') bitten(i);
      });
      if (sponges.length) return now.flowers.forEach((m, i) => was?.quarry && was.quarry.flowers[i] !== m && sponges[i]!.stir(far(sponges[i]!) < NEAR));
      now.flowers.forEach((m, i) => was?.quarry?.flowers[i] === 'open' && m !== 'open' && snapped(i, m));
    },
    step(dt, t, show, friends) {
      crew = friends;
      said = { ...said, late: said.late - dt };
      fullFor = Math.max(0, fullFor - dt);
      sponges.forEach((s, i) => s.step(dt, t, now?.flowers[i] ?? 'open'));
      for (const o of all) o.step(dt, t, show);
      beds.forEach((f, i) => f.step(dt, t, now?.flowers[i] ?? 'open'));
    },
    hints() {
      if (!now || you.caught !== null) return [];
      const here = now.all.flatMap((q, i) => (q.mood !== 'caught' && far(q) < (kind === 'bird' || kind === 'shoal' ? NEAR : IN_SIGHT) ? [{ i, mood: q.mood, x: all[i]!.p.x, y: all[i]!.p.y }] : [])).sort((a, b) => far(a) - far(b));
      if (kind === 'shoal') return here[0] ? [shoalSign(here[0])] : [];
      if (kind === 'hider') return here[0] ? hiderSigns(here[0]) : [];
      const ripe = here.find((q) => q.mood === 'torn' || q.mood === 'sits' || q.mood === 'held');
      if (ripe) return [sign(ripe.x, ripe.y, ripe.mood === 'held' ? 'Eat it out!' : ripe.mood === 'sits' ? 'Get it from behind!' : 'Now!')];
      const trap = beds.find((f, i) => now!.flowers[i] === 'open' && far(f) < AT_IT);
      if (trap && !here.some((q) => far(q) < AT_IT)) return [sign(trap.x, trap.y, 'Keep out!')];
      const next = here[0];
      if (!next) return [];
      if (kind === 'bird') return next.mood === 'calm' && Math.abs(you.root.position.x - next.x) < 7 ? [sign(next.x, w.level.surface - SHALLOW / 2, 'Drive small fish up here')] : [];
      return [sign(next.x, next.y, kind === 'dart' ? 'One on each side!' : 'Drive it into a flower!')];
    },
    marks: () => [
      ...(now?.all ?? []).flatMap((q): Mark[] => (q.mood === 'caught' || q.mood === 'hid' ? [] : [{ at: [q.x, Math.min(q.y, w.level.surface + 2)], color }])),
      ...sponges.map((f): Mark => ({ at: [f.x, f.y], color: SPINY })),
      ...beds.map((f): Mark => ({ at: [f.x, f.y], color: RED })),
    ],
  };
}
