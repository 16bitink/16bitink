import type { Body } from '../logic/bodies';
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { mouthAt, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Place } from '../engine/place';
import { pushFishOut, pushOut } from '../levels/push';
import type { LevelDef, Spring } from '../levels/types';
import type { IcePiece } from './ice';
import type { Aside } from '../logic/aside';
import type { Nerve } from '../logic/flee';
import type { Statue } from '../logic/statue';
import { ABILITIES, POOLS, type AbilityId, type Owned } from '../logic/evolve';
import { force, stride, swimSpeed } from '../logic/growth';

export const HEARTS = 3;
/** What each Winter coat adds to the time nothing can bite you after a bite, in seconds. */
const COAT = 1.5;
export const MIRROR_EVERY = 20;
/** What each Fast wake adds to your speed after a dash. */
const WAKE = 0.3;

export interface Prey extends Fish {
  readonly skin: string; nerve: Nerve; aside: Aside;
  /** Its page in the sea book of the open sea. */
  readonly page?: string;
  /** The open sea: a special fish that keeps its own size, is worth this many times more, and does not come back once eaten. */
  readonly treat?: { readonly size: number; readonly times: number };
  gone?: boolean;
  /** The hunter that has it in its mouth, when that is not you. */
  taker?: Predator;
  /** What it swims away from. */
  threat?: { readonly x: number; readonly y: number };
  /** Seconds until it may turn with its shoal again. */
  turned?: number;
}
export interface Predator extends Fish { readonly home: { readonly x: number; readonly y: number }; readonly marked: boolean; away: number; eaten: boolean; readonly page?: string; /** The open sea: the small fish it is after, seconds left of that chase, until it is hungry again, and in which it leaves you alone. */ quarry?: Prey | undefined; chasing?: number; fed?: number; content?: number; /** Frightened: it swims away from you. */ fright?: number; /** Seconds left in a block of ice. */ frozen: number; /** Only for stone hunters that sleep. */ statue?: Statue; /** Its glow when it is awake. */ awake?: number }
export interface Door { readonly x: number; readonly y: number; readonly r: number; readonly need: number; readonly exit?: true; readonly look: 'crystal' | 'knot' | 'gate' | 'block' | 'petals'; /** Two friends have to push it at the same time: the host says when it breaks. */ readonly pair?: true; /** Only Stone breaker breaks it. */ readonly ram?: true; /** Said to whoever bumps into it. */ readonly hint?: string; /** Rolls a stone door aside, from 0 to 1. */ readonly roll?: (k: number) => void; readonly color: string; readonly mesh: THREE.Object3D; readonly hit: { value: number }; readonly lamp: Lamp; broken: boolean }
export interface PearlThing { readonly x: number; readonly y: number; readonly mesh: THREE.Mesh; readonly lamp: Lamp; taken: boolean }

/** The part of the water on the screen: its middle, and half its width and height. */
export interface Sight { x: number; y: number; across: number; up: number }
/** Whether something this long, with its glow, would show. Always false in a level, which has rules of its own. */
export const inSight = (w: Pick<World, 'sight'>, x: number, y: number, size: number): boolean =>
  w.sight !== undefined && Math.abs(x - w.sight.x) < w.sight.across + GLOW + size * 2 && Math.abs(y - w.sight.y) < w.sight.up + GLOW + size;
const GLOW = 1.2;

/** Everything the rules read and change while a level is being played. */
export interface World {
  readonly level: LevelDef;
  /** The bubble springs that blow now. */
  springs: readonly Spring[];
  readonly place: Place;
  readonly you: Fish;
  readonly yourLamp: Lamp;
  readonly shoal: readonly Prey[];
  /** The open sea: how big the small fish are in each place, whatever your own size. In a level they fit you. */
  readonly sizesAt?: (x: number, y: number) => readonly [least: number, most: number];
  /** The open sea: what the screen shows now. Nothing comes or goes inside it. */
  readonly sight?: Sight;
  /** The open sea: writes whoever you eat into the sea book. */
  met?(page: string): void;
  /** The open sea: how many times more every meal is worth now. */
  feast?: number;
  /** The open sea: lives a beaten giant gave you. */
  armour?: number;
  readonly predators: readonly Predator[];
  /** Root eels in their holes. */
  readonly eels: readonly Fish[];
  readonly doors: readonly Door[];
  readonly pearls: readonly PearlThing[];
  /** Secrets opened on this visit. */
  readonly found: Set<number>;
  /** The glowing plates of the stone doors. */
  readonly plates: { readonly x: number; readonly y: number; readonly on: boolean }[];
  /** Seconds until Mirror scales can turn away a bite again, and seconds left of the Fast wake. */
  mirror: number;
  surge: number;
  /** Where your lips are this frame. */
  readonly lips: THREE.Vector3;
  /** Where the player wants to go, in units a second. */
  readonly wish: THREE.Vector2;
  /** 0 to 1: held between two rocks with open water ahead. The nose then gives way, so the body can lead. */
  pinned: number;
  /** How fast you have really been getting where you steer, smoothed. */
  progress: number;
  /** The same, counting how other fish hold you back, and where you were after the last frame. */
  headway: number;
  readonly was: THREE.Vector2;
  steering: boolean;
  /** Seconds in the air, 0 in the water. */
  air: number;
  /** Ice on the water that nobody has broken yet. */
  ice: readonly IcePiece[];
  /** Lying on the ice right now, and for how many seconds on this trip out of the water. */
  iced: boolean;
  sliding: number;
  /** Hopping over rock back to the water: -1 left, 1 right, 0 not on rock. */
  flop: number;
  /** 0 warm, 1 frozen through. Only moves in a level with cold water. */
  chill: number;
  /** Seconds of pushing up against the surface. */
  pushing: number;
  /** Seconds of hopping on dry rock without a break, and where you last left the water. */
  hopping: number;
  readonly leaptFrom: THREE.Vector2;
  /** The Skipping stone jump of this flight is used up. */
  skipped: boolean;
  /** The gentle flying animals over the water that you can eat now. */
  meals?: () => readonly { readonly x: number; readonly y: number }[];
  /** Gentle flying animals caught in this visit. */
  rays: number;
  step: number;
  points: number;
  hearts: number;
  own: Owned;
  eaten: number;
  /** The open sea: the biggest size your body can reach now. A bigger fish keeps its size. */
  readonly most?: number;
  /** The Warm Deep: the wave that carries you now. */
  push?: THREE.Vector2;
  /** Where nobody hunts: somebody is telling a story there. */
  calm?: readonly THREE.Vector2[];
  /** Those of the story near you. They stay where they are, and nobody swims through them. */
  firm?: () => readonly Body[];
  /** Seconds left in which nothing can bite you. */
  safe: number;
  dash: number;
  /** How far the water has yet to rise. */
  rising: number;
  /** Seconds left of the moment you grew: light, bubbles, and nothing can bite you. The cards wait for it. */
  grew: number;
  /** Growth picks not made yet. */
  pending: number;
  /** Seconds the picture still holds after a bite, and how hard it shakes. */
  hold: number;
  kick: number;
  say(text: string, seconds?: number): void;
  changed(): void;
}

export const speedOf = (w: World): number => swimSpeed(w.own) * stride(w.you.size) * (w.surge > 0 ? 1 + w.own.surge * WAKE : 1);
export const maxHearts = (w: World): number => HEARTS + w.own.life + (w.armour ?? 0);
export const isFull = (w: World): boolean => w.step >= w.level.full;
/** As big as you can get here. In the open sea that changes with the giants you wake. */
export const isGrown = (w: World): boolean => w.step >= (w.most ?? w.level.full);
export const freeWater = (w: World, x: number, y: number, r: number): boolean =>
  x > w.level.world.left + 2 && x < w.level.world.right - 2 && y < w.level.surface - 0.6 && w.place.field.solid(x, y) > r;

/** Pushes a circle out of the rock, along the shortest way. */
export const unstick = (w: World, p: THREE.Vector3, ox: number, oy: number, r: number): void => pushOut(w.place.field.solid, p, ox, oy, r);

/** Keeps a whole hunter or giant, nose to tail, out of rock and crystals. With `mayEnter`, one that still comes in from beyond the edge of the map is left alone. */
export function keepOut(w: World, f: Fish, mayEnter = false): void {
  const q = f.root.position;
  if (!mayEnter || w.place.field.solid(q.x, q.y) > 0) pushFishOut(w.place.field.solid, q, f.dir, f.inner.rotation.z, f.size, w.doors);
}
export const crystalAt = (w: World, x: number, y: number, r = 0): boolean => w.doors.some((c) => !c.broken && Math.hypot(x - c.x, y - c.y) < c.r + r);

/** True when no rock and no crystal is in the way. */
export function sees(w: World, a: THREE.Vector3, b: THREE.Vector3): boolean {
  for (let i = 1; i < 6; i++) {
    const [x, y] = [a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6];
    if (w.place.field.solid(x, y) < 0.1 || crystalAt(w, x, y)) return false;
  }
  return true;
}

export function setLamp(l: Lamp, power: number, halo: number): void {
  l.power = power;
  l.halo = halo;
}

/** You lose a life and are thrown aside. `lose` is called with the last one. */
export function hurt(w: World, away: number, lose: () => void): void {
  if (w.own.mirror && w.mirror <= 0) {
    w.mirror = MIRROR_EVERY;
    w.safe = 1.3;
    w.you.v.set(away * 9, 2);
    w.you.flash = 1;
    w.place.burst(w.you.root.position.x, w.you.root.position.y, '#f0fbff', 80, 10, 1.3);
    sound.play('knock', { pitch: 1.5 });
    return w.say('It bounced off your scales!');
  }
  w.you.v.set(away * 13, 3);
  w.safe = 1.8 + w.own.coat * COAT;
  w.hearts--;
  sound.play('hurt');
  w.hold = 0.07;
  w.kick = 0.22;
  if (w.hearts <= 0) lose();
  w.changed();
}

/** Something with teeth got you. */
export function bitten(w: World, by: Fish, lose: () => void): void {
  const p = w.you.root.position;
  const m = mouthAt(by, new THREE.Vector3(), 0.95);
  by.chomp = by.flash = 1;
  by.shut = 0.9;
  by.gape.value *= 0.3;
  w.place.burst(m.x, m.y, '#ff5a1c', 40, 6);
  const away = Math.sign(p.x - by.root.position.x) || 1;
  if (w.own.shock) {
    by.stun = 4;
    w.place.burst(p.x, p.y, '#ffe14b', 90, 11, 1.4);
    w.say('Shocked it!');
  }
  hurt(w, away, lose);
}

export const ABILITY_TINT: Readonly<Partial<Record<AbilityId, string>>> = { jaws: '#ff8a2a', fins: '#ff4be0', glow: '#5ff3ff', shock: '#ffe14b', heal: '#7dffb0', leap: '#ffd05a', skip: '#ff8ad0', dive: '#8fd8ff', cloak: '#7dff9a', horn: '#ffe6b8', slide: '#b8f4ff', freeze: '#8fdcff', regrow: '#ff9ab0', ram: '#ffd08a', echo: '#8df0ff', hush: '#b8a8ff', mirror: '#f0f8ff' };
/** The cards that break crystal sooner. */
const BREAKERS = ['jaws', 'horn', 'ram'] as const;
/** What to do about ice or crystal that is still too hard, counting the cards you have. */
export const howToBreak = (w: World, need: number): string =>
  `Grow to size ${need - force(w.own)}${BREAKERS.filter((id) => canFind(w, id)).map((id) => `, or find ${ABILITIES[id].name}`).join('')}.`;
/** Whether this chapter's fish can ever have an ability, so no hint names one it cannot find. */
export const canFind = (w: World, id: AbilityId): boolean => POOLS[w.place.biome.fish].includes(id);
