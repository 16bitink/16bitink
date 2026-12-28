/** The Warm Deep, alive: every thump sends a wave through the rock that carries you, opens the petals and lights what is hidden. At its source waits the end of the story. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { hasBiome, loadPictures, tex } from '../engine/assets';
import type { Lamp } from '../engine/glow';
import { seaMaterial, shared } from '../engine/sea';
import type { Point } from '../levels/types';
import { setLamp, type Door, type World } from '../play/world';
import { makeFloating } from './floating';
import { makePetals, type Petals } from './petals';
import { PLAYS } from './talk';
import { swell, TELLERS } from './tale';
import { SONGS, SOURCE } from './warmDeep';
import { carries, everyAt, FELT_FROM, heartStep, mayOpen, passes, songMark, songsHeard, WAVE, WAY, WOKE, type HeartStep } from './warmTale';

const GOLD = '#ffc85a';
const ROSE = '#ff9a7a';
/** How fast a wave carries you, for how long, and how much of that is left when you swim against it. */
const PUSH = 7.5;
const CARRIES = 2.4;
const AGAINST = 0.2;
/** Petals open when you are this near, in seconds. */
const OPENS = 30;
const FOLDS = 1.5;
const SHOWS = 95;
/** The songs are heard and seen from here. */
const HEARS = 48;
const TAKE = 1.5;
/** The heart: how tall, how far back in the wall, and how near you come to touch it. */
const TALL = 13;
const ASPECT = 1.03;
const DEPTH = -4.2;
/** How far its middle bulges out, against its height. */
const BULGE = 0.2;
const TOUCH = 8;
/** The songs go round it. */
const ROUND = 9;
/** Its end: the first song after this, each this long, then the light. */
const FIRST = 1.4;
const EACH = 1.25;
/** Where your fish listens, beside the middle of the heart, and how fast it goes there. */
const LISTENS: Point = [-3.5, -3.5];
const REST = 3;
const LIGHT = FIRST + EACH * SONGS.length + 0.8;

/** The photo of the heart, bent forward in its middle. */
function bulging(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(ASPECT, 1, 18, 18);
  const at = g.attributes.position!;
  for (let i = 0; i < at.count; i++) at.setZ(i, BULGE * Math.sqrt(Math.max(0, 1 - Math.min(1, (at.getX(i) * 1.9) ** 2 + (at.getY(i) * 1.9) ** 2))));
  return g;
}

export interface WarmHeart {
  /** How long to the next thump, when the usual is this long. */
  every(usual: number): number;
  /** The sea has just gone thump. */
  thump(): void;
  readonly step: HeartStep;
  /** You are in the last moments of the story. */
  readonly ending: boolean;
  /** How it swims then: gently to a place before the heart. */
  rests(at: Point): Point;
  tick(dt: number, t: number): void;
  dispose(): void;
}
export interface HeartEvents {
  marked(): void;
  tell(text: string): void;
  /** A song was found. */
  song(): void;
  /** The heart is awake, and the light comes. */
  light(): void;
}

export function makeWarmHeart(w: World, marks: Set<string>, over: () => boolean, on: HeartEvents): WarmHeart {
  const { place, you } = w;
  const p = you.root.position;
  const near = (at: Point, far: number): boolean => Math.abs(p.x - at[0]) < far && Math.hypot(p.x - at[0], p.y - at[1]) < far;
  const petals = w.doors.filter((d) => d.look === 'petals').map((door) => ({ door, at: [door.x, door.y] as Point, open: door.broken ? 1 : 0, view: undefined as Petals | undefined }));
  const songs = SONGS.map((s) => {
    const { item } = TELLERS.find((q) => q.name === s.of)!;
    return { ...s, light: item.light, spot: new THREE.Vector2(...s.at), view: makeFloating(place, `item_${s.key}`, { tall: 2.6, light: item.light }) };
  });
  const push = new THREE.Vector2();
  w.push = push;
  shared.uPulseFrom.value = FELT_FROM;
  shared.uPulse.value.set(SOURCE[0], SOURCE[1], 0, 0);
  let since = 99;
  let carried = 0;
  let time = -1;
  let told = false;
  let body: { readonly mesh: THREE.Mesh; readonly glow: { value: number }; readonly lamp: Lamp } | undefined;
  let asked = false;
  const stepNow = (): HeartStep => heartStep(marks, over(), petals.at(-1)!.door.broken);

  function build(): void {
    asked = true;
    loadPictures(['fig_heart', 'fig_heart_n']).then(() => {
      const glow = { value: 1 };
      const mesh = new THREE.Mesh(bulging(), seaMaterial({ map: tex('fig_heart'), normals: tex('fig_heart_n'), kind: 'relief', cut: true, wet: 0.45, near: 0.7, glow }));
      mesh.position.set(SOURCE[0], SOURCE[1], DEPTH);
      place.group.add(mesh);
      body = { mesh, glow, lamp: place.lamp(SOURCE[0], SOURCE[1], 1.2, GOLD, 0, 0, { shine: 0.6, behind: 4 }) };
    }).catch((err: unknown) => {
      asked = false;
      console.warn('[inkfish2] the heart is missing', err);
    });
  }
  function open(i: number): void {
    const { door, at } = petals[i]!;
    door.broken = true;
    setLamp(door.lamp, 0, 0);
    sound.play('door', { pitch: 1.15 });
    place.burst(...at, GOLD, 90, 7, 1.3);
    if (i === 0) marks.add(WAY);
    on.tell(i === 0 ? 'The petals open. Warm water flows out, and something in there goes thump...' : i === petals.length - 1 ? 'The last petals open. Swim to the light!' : 'The wave has opened the petals!');
    w.changed();
    on.marked();
  }
  /** What the front of the wave does as it goes by. */
  function wash(before: number, now: number, t: number): void {
    const step = stepNow();
    petals.forEach(({ door, at }, i) => {
      if (door.broken || !near(at, OPENS + door.r) || !passes(at, before, now)) return;
      if (mayOpen(i, step)) return open(i);
      door.hit.value = 1;
      place.ring(...at, GOLD, door.r + 3);
      if (step === 'songs' && i > 0) on.tell(`These petals are waiting for the four songs. You have heard ${songsHeard(marks)}.`);
    });
    for (const s of songs) if (!marks.has(songMark(s.key)) && near(s.at, HEARS) && passes(s.at, before, now)) {
      sound.play(PLAYS[s.key], { gain: 0.4 });
      place.ring(...s.at, s.light, 7);
    }
    // Hollow walls and pearls glint as the wave runs through them.
    w.level.secrets!.forEach((s, i) => {
      if (!w.found.has(i) && s.x > FELT_FROM && near([s.x, s.y], HEARS) && passes([s.x, s.y], before, now)) place.burst(s.x, s.y, GOLD, 26, 3, 0.9);
    });
    if (p.x < FELT_FROM || !passes([p.x, p.y], before, now)) return;
    carried = CARRIES;
    if (!told && carries(p.x, p.y) && step === 'songs') {
      told = true;
      on.tell('Every thump sends a wave through these halls. Let it carry you!');
    }
    for (let i = 0; i < 16; i++) place.spark(p.x + (Math.random() - 0.5) * 9, p.y + (Math.random() - 0.5) * 7, 0.4, Math.cos(t + i) * 2, Math.sin(t * 2 + i) * 2, GOLD, 0.14, 0.9);
  }
  function drag(dt: number): void {
    carried = Math.max(0, carried - dt);
    const way = carried > 0 && w.air <= 0 ? carries(p.x, p.y) : undefined;
    if (!way) return void push.multiplyScalar(Math.max(0, 1 - dt * 5));
    const against = w.steering && w.wish.x * way[0] + w.wish.y * way[1] < -1;
    const k = PUSH * Math.sin((carried / CARRIES) * Math.PI) * (against ? AGAINST : 1);
    push.lerp(new THREE.Vector2(way[0] * k, way[1] * k), Math.min(1, dt * 6));
  }
  function doors(dt: number): void {
    for (const q of petals) {
      const shows = Math.abs(p.x - q.at[0]) < SHOWS;
      if (shows && !q.view && hasBiome('heart')) q.view = makePetals(q.door.mesh as THREE.Group, q.door.r);
      q.door.mesh.visible = shows;
      if (!q.view || !shows) continue;
      if (q.door.broken) q.open = Math.min(1, q.open + dt / FOLDS);
      q.view.fold(q.open);
      q.view.glow.value = 1.1 + q.door.hit.value * 2 + (q.door.broken ? 0 : swell(since - Math.hypot(q.at[0] - SOURCE[0], q.at[1] - SOURCE[1]) / WAVE) * 2.5);
    }
  }
  function sing(dt: number, t: number): void {
    songs.forEach((s, i) => {
      const mark = songMark(s.key);
      const has = marks.has(mark);
      if (!has && w.air <= 0 && Math.hypot(p.x - s.spot.x, p.y - s.spot.y) < TAKE + you.size) {
        marks.add(mark);
        sound.play(PLAYS[s.key]);
        you.flash = 1;
        place.burst(s.spot.x, s.spot.y, s.light, 110, 8, 1.5);
        place.ring(s.spot.x, s.spot.y, s.light, 12);
        const left = SONGS.length - songsHeard(marks);
        on.tell(`${s.of}'s song! It was heard all the way down here. ${left ? `${left} more ${left > 1 ? 'are' : 'is'} singing.` : 'Now all four sing together.'}`);
        on.song();
        on.marked();
      }
      if (has) {
        const a = t * 0.35 + (i / songs.length) * Math.PI * 2;
        const close = time < 0 ? 1 : Math.max(0.15, 1 - Math.max(0, time - FIRST - i * EACH) / EACH);
        s.spot.set(SOURCE[0] + Math.cos(a) * ROUND * close, SOURCE[1] + Math.sin(a) * ROUND * 0.8 * close);
      }
      s.view.step([s.spot.x, s.spot.y], Math.abs(p.x - s.spot.x) < 70, t);
    });
  }
  function heart(dt: number, t: number): void {
    if (!asked && hasBiome('heart') && Math.abs(p.x - SOURCE[0]) < SHOWS) build();
    if (!body) return;
    const shows = Math.abs(p.x - SOURCE[0]) < SHOWS;
    body.mesh.visible = shows;
    if (!shows) return setLamp(body.lamp, 0, 0);
    const k = swell(since);
    body.mesh.scale.setScalar(TALL * (1 + k * 0.07));
    body.mesh.rotation.y = Math.sin(t * 0.5) * 0.12;
    body.glow.value = 0.9 + k * 2.4;
    setLamp(body.lamp, 4 + k * 7, 9 + k * 5);
    if (time < 0 && stepNow() === 'touch' && w.air <= 0 && near(SOURCE, TOUCH + you.size)) {
      time = 0;
      sound.play('thump', { gain: 1.3 });
      since = 0;
      place.ring(...SOURCE, GOLD, 24);
    }
  }
  /** The four songs in turn, each answered, then the light. */
  function finish(dt: number): void {
    if (time < 0 || time > LIGHT) return;
    const before = time;
    time += dt;
    // So much that you do not blink.
    w.safe = 10;
    songs.forEach((s, i) => {
      const at = FIRST + i * EACH;
      if (before >= at || time < at) return;
      sound.play(PLAYS[s.key]);
      since = 0;
      place.ring(...SOURCE, s.light, 16 + i * 5);
      place.burst(...SOURCE, i % 2 ? ROSE : GOLD, 120, 10, 1.6);
    });
    if (time < LIGHT) return;
    marks.add(WOKE);
    on.marked();
    on.light();
  }

  return {
    every: (usual) => everyAt(p.x, p.y, usual),
    thump() {
      since = 0;
    },
    get step() {
      return stepNow();
    },
    get ending() {
      return time >= 0 && time <= LIGHT;
    },
    rests: ([x, y]) => [Math.max(-REST, Math.min(REST, SOURCE[0] + LISTENS[0] - x)), Math.max(-REST, Math.min(REST, SOURCE[1] + LISTENS[1] - y))],
    tick(dt, t) {
      const before = since;
      since += dt;
      const front = since * WAVE;
      shared.uPulse.value.set(SOURCE[0], SOURCE[1], front, p.x > FELT_FROM - 80 ? Math.max(0.35, 1 - front / 1400) * (front > 1200 ? 0 : 1) : 0);
      if (p.x > FELT_FROM - 60) wash(before, since, t);
      drag(dt);
      doors(dt);
      sing(dt, t);
      heart(dt, t);
      finish(dt);
    },
    dispose() {
      shared.uPulse.value.w = 0;
      body?.mesh.geometry.dispose();
      (body?.mesh.material as THREE.Material | undefined)?.dispose();
    },
  };
}
