import * as THREE from 'three';
import { sound } from '../audio/sound';
import { mouthAt, type Fish } from '../engine/fish';
import { pushOffCrystals } from '../levels/push';
import { biteFor, bitePitch } from '../logic/soundbook';
import { IN_PLACE } from '../logic/aside';
import { CALM, fleeSpeed, nerveAfter, shyness, startles, TEMPERS } from '../logic/flee';
import { ALARM, MISSED, scares } from '../logic/foodChain';
import { fedTo, canEat, pointsFor, sizeOf } from '../logic/growth';
import { bloom } from './bloom';
import { ceilingAt } from './ice';
import { crystalAt, freeWater, inSight, maxHearts, setLamp, unstick, type Predator, type Prey, type World } from './world';

/** Farther from you than this, small fish move to somewhere closer. */
const FAR = 25;
const HEAL_EVERY = 8;
/** Fish this near swim as one shoal. */
const SCHOOL = 5;
/** A small fish snatched from a hunter is worth this many times more. */
const STOLEN = 2;
/** In the open sea a meal is worth more the bigger it is: this much for a fish of size 1. Then it pays to move on to bigger water. */
const MEAL = 5;
export const HUNTER = 20;
export const worth = (size: number, each: number): number => Math.max(1, Math.round(size * each));
const colorOf = (f: Morsel): string => f.color;
const isPredator = (f: Morsel): f is Predator => 'home' in f;
const between = (a: number, b: number): number => a + Math.random() * (b - a);

/** Anything a mouth can take: a fish, or a crab. */
export type Morsel = Pick<Fish, 'root' | 'size' | 'shown' | 'caught' | 'from' | 'color' | 'stun'>;

export const edible = (w: World, f: Morsel): boolean =>
  canEat(f.size, w.you.size, w.own) || (isPredator(f) && f.frozen > 0) || (f.stun > 0 && f.size < w.you.size * 1.2);

/** In the open sea new fish come from this far beyond the edge of the screen, and those farther off than `LEFT` move closer. */
const BEYOND = 6;
const LEFT = 10;
/** This share of them comes from where you are going, so there is always food ahead. */
const AHEAD = 0.6;
/** For so many tries only water with an open way to you counts. In a hall the fish would otherwise wait behind its walls, and you would swim alone. */
const OPEN_WAY = 60;
export function openWay(w: World, x: number, y: number): boolean {
  const { x: px, y: py } = w.you.root.position;
  const steps = Math.ceil(Math.hypot(x - px, y - py));
  for (let i = 1; i < steps; i++) if (w.place.field.solid(px + ((x - px) * i) / steps, py + ((y - py) * i) / steps) < 0) return false;
  return true;
}
/** Puts a fish of the right size for that water beyond the edge of the screen. With `anywhere` it may be in the picture: only while nobody looks. False when there was no room, and it stays where it was. */
export function placeAtSea(w: World, f: Prey, anywhere = false): boolean {
  const { x: cx, y: cy, across, up } = w.sight!;
  const heading = Math.atan2(w.you.v.y, w.you.v.x);
  const moves = w.you.v.length() > 1;
  f.caught = null;
  f.stun = 0;
  f.nerve = CALM;
  f.aside = IN_PLACE;
  let found = false;
  for (let i = 0; i < 90; i++) {
    const a = moves && Math.random() < AHEAD ? heading + between(-0.8, 0.8) : Math.random() * 6.28;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    // From the middle of the screen to its edge in this direction.
    const edge = Math.min(across / Math.max(0.01, Math.abs(ux)), up / Math.max(0.01, Math.abs(uy)));
    const r = anywhere ? between(3, edge + BEYOND) : edge + between(2, BEYOND + i * 0.03);
    const [x, y] = [cx + ux * r, cy + uy * r];
    f.size = f.treat?.size ?? between(...w.sizesAt!(x, y));
    if (!freeWater(w, x, y, 0.3 + f.size * 0.75) || (!anywhere && inSight(w, x, y, f.size)) || (i < OPEN_WAY && !openWay(w, x, y))) continue;
    f.root.position.set(x, y, 0);
    found = true;
    break;
  }
  f.dread.value = edible(w, f) ? 0 : 1;
  // It comes swimming into the picture, not away from it.
  f.dir = anywhere ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(cx - f.root.position.x) || 1;
  f.speed = between(0.9, 1.9);
  f.shown = f.size;
  f.root.scale.setScalar(f.size);
  return found;
}
const isLeftBehind = (w: World, x: number, y: number): boolean =>
  Math.abs(x - w.sight!.x) > w.sight!.across + LEFT || Math.abs(y - w.sight!.y) > w.sight!.up + LEFT;

/** Prey appear just out of sight, never inside rock. In a level about one in five is a bit bigger than you, a meal for strong jaws. */
export function placePrey(w: World, f: Prey, near = 9, far = 19): void {
  if (w.sight) return void placeAtSea(w, f);
  const p = w.you.root.position;
  f.size = Math.random() < 0.2 ? w.you.size * between(1.05, 1.13) : Math.max(0.17, w.you.size * between(0.35, 0.78));
  f.caught = null;
  f.stun = 0;
  f.nerve = CALM;
  f.aside = IN_PLACE;
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * 6.28;
    const r = between(near, far + i * 0.2);
    const x = p.x + Math.cos(a) * r;
    const y = p.y + Math.sin(a) * r * 0.7;
    if (!freeWater(w, x, y, 0.5 + f.size)) continue;
    f.root.position.set(x, y, 0);
    break;
  }
  f.dread.value = edible(w, f) ? 0 : 1;
  f.dir = Math.random() < 0.5 ? -1 : 1;
  f.speed = between(0.9, 1.9);
  f.shown = 0.01;
  f.root.scale.setScalar(f.shown);
}

/** In the open sea small fish turn back where the water of bigger or smaller ones begins. */
function strays(w: World, f: Prey, nose: number, y: number): boolean {
  const fits = (x: number): boolean => {
    const [least, most] = w.sizesAt!(x, y);
    return f.size >= least && f.size <= most;
  };
  return w.sizesAt !== undefined && !f.treat && fits(f.root.position.x) && !fits(nose);
}

/** The open sea: the hunter near enough to frighten this fish, if any. */
const hunterNear = (w: World, f: Prey): Predator | undefined =>
  w.predators.find((h) => h.away <= 0 && h.stun <= 0 && h.caught === null && h.size > f.size * 1.2 && scares(Math.hypot(h.root.position.x - f.root.position.x, h.root.position.y - f.root.position.y), h.size, h.quarry === f));
/** One fish takes fright, and those beside it do too. */
function alarm(w: World, f: Prey, from: { readonly x: number; readonly y: number }): void {
  const q = f.root.position;
  const temper = TEMPERS[w.place.biome.name];
  for (const o of w.shoal) {
    if (o === f || o.nerve.fear > 0 || o.nerve.tired > 0 || Math.hypot(o.root.position.x - q.x, o.root.position.y - q.y) > ALARM) continue;
    o.nerve = nerveAfter(o.nerve, 0, true, temper);
    o.threat = from;
  }
}
/** Calm fish of one kind keep together: the same way, near the same depth. */
function school(w: World, f: Prey, dt: number): void {
  f.turned = Math.max(0, (f.turned ?? 0) - dt);
  const q = f.root.position;
  const mates = w.shoal.filter((o) => o !== f && o.skin === f.skin && o.caught === null && Math.hypot(o.root.position.x - q.x, o.root.position.y - q.y) < SCHOOL);
  if (!mates.length) return;
  const mean = (of: (o: Prey) => number): number => mates.reduce((n, o) => n + of(o), 0) / mates.length;
  f.v.y += THREE.MathUtils.clamp(mean((o) => o.root.position.y) - q.y, -1, 1) * 0.35;
  f.v.x += THREE.MathUtils.clamp(mean((o) => o.root.position.x) - q.x, -1, 1) * 0.3;
  if (f.turned > 0 || mean((o) => o.dir) * f.dir >= 0) return;
  f.turned = 2.5;
  if (w.place.field.solid(q.x - f.dir * (1.5 + f.size), q.y) > 0.4) f.dir *= -1;
}
/** Away from you, or along the rock when it is in the way. False while it is calm. */
function flee(w: World, f: Prey, dt: number, gap: number): boolean {
  const temper = TEMPERS[w.sizesAt ? w.place.biome.name : w.level.biome ?? 'reef'];
  const scared = w.steering && w.air <= 0 && !w.iced && f.stun <= 0 && edible(w, f) && startles({ gap, size: w.you.size, speed: w.you.v.length(), shy: shyness(w.level.number, w.level.goal.kind === 'escape'), own: w.own }, temper);
  const hunter = w.sizesAt && !scared ? hunterNear(w, f) : undefined;
  const calm = f.nerve.fear <= 0;
  f.nerve = nerveAfter(f.nerve, dt, scared || hunter !== undefined, temper);
  if (w.sizesAt && (scared || hunter)) f.threat = scared ? w.you.root.position : hunter!.root.position;
  if (w.sizesAt && calm && f.nerve.fear > 0) alarm(w, f, f.threat!);
  const pace = fleeSpeed(f.nerve, temper);
  if (!pace) return false;
  const q = f.root.position;
  const p = f.threat ?? w.you.root.position;
  const far = f.threat ? Math.hypot(q.x - p.x, q.y - p.y) : gap;
  const [x, y] = [(q.x - p.x) / (far || 1), (q.y - p.y) / (far || 1)];
  const side = Math.sign(x) || f.dir;
  const { solid } = w.place.field;
  const wall = solid(q.x + side * (0.7 + f.size), q.y) < 0.25 || crystalAt(w, q.x + side * (0.7 + f.size), q.y);
  // Up or down the rock, whichever has more room.
  const up = solid(q.x, q.y + 1.2) > solid(q.x, q.y - 1.2) ? 1 : -1;
  f.dir = side;
  if (wall) f.v.set(0, up * pace);
  else f.v.set(x * pace, y * pace * 0.8);
  return true;
}

export function drift(w: World, f: Prey, dt: number, t: number): void {
  const q = f.root.position;
  const p = w.you.root.position;
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  if (w.sight ? isLeftBehind(w, q.x, q.y) : d > FAR) placePrey(w, f, 13, 20);
  f.v.set(f.dir * f.speed, Math.sin(t * 0.8 + f.bob) * 0.5);
  if (w.own.glow && edible(w, f) && d < 5 + w.own.glow * 2 && d > 1) {
    f.v.x += ((p.x - q.x) / d) * 1.1;
    f.v.y += ((p.y - q.y) / d) * 1.1;
    if (Math.abs(p.x - q.x) > 1) f.dir = Math.sign(p.x - q.x);
  }
  if (w.sizesAt) school(w, f, dt);
  const nose = q.x + f.dir * (0.9 + f.size);
  if (flee(w, f, dt, d)) f.want = 0;
  else if (w.place.field.solid(nose, q.y) < 0.25 || crystalAt(w, nose, q.y) || strays(w, f, nose, q.y)) f.dir *= -1;
  q.z += ((f.aside.gives > 0 ? -1.4 * f.size - w.you.size : 0) - q.z) * Math.min(1, dt * 6);
  const { x: fromX, y: fromY } = q;
  q.x += f.v.x * dt;
  q.y = Math.min(ceilingAt(w, q.x, 0.2 + f.size * 0.7, 0.6), q.y + f.v.y * dt);
  pushOffCrystals(w.doors, q, 0, 0, 0.2 + f.size * 0.7);
  unstick(w, q, 0, 0, 0.2 + f.size * 0.7);
  if (!w.sizesAt) return;
  // A big fish squeezed between two rocks glides out. It does not jump.
  const moved = Math.hypot(q.x - fromX, q.y - fromY);
  const most = GLIDE * dt;
  if (moved > most) [q.x, q.y] = [fromX + ((q.x - fromX) * most) / moved, fromY + ((q.y - fromY) * most) / moved];
}
/** In the open sea no small fish moves faster than this. */
const GLIDE = 14;

/** Your mouth opens as prey comes close in front, and the bite starts when it is within reach. */
export function seek(w: World, f: Morsel): void {
  const { you, lips } = w;
  const q = f.root.position;
  const p = you.root.position;
  // Lying on ice, you cannot reach what swims under it.
  if (!w.steering || w.iced || (q.x - p.x) * you.dir <= -0.3 * you.size || !edible(w, f)) return;
  const gap = Math.hypot(q.x - lips.x, q.y - lips.y);
  const reach = you.size * (1 + w.own.jaws * 0.35 + (isPredator(f as Morsel) ? 0 : w.own.gulp * 0.4));
  you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1.1 * reach + f.size, 3.6 * reach + f.size));
  if (gap > reach * 0.95 + f.size * 1.5 || you.shut > 0) return;
  f.caught = 0;
  f.from.copy(q);
  // In a level the bite pulls you along. A big fish in the open sea bites all the time, so there it goes only where you steer.
  if (!w.sizesAt) {
    you.v.x += (q.x - p.x) * 3;
    you.v.y += (q.y - p.y) * 3;
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * 6.28;
    const r = between(0.5, 1.1);
    w.place.spark(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 0.3, (lips.x - q.x) * 3 - Math.cos(a) * r * 4, (lips.y - q.y) * 3 - Math.sin(a) * r * 4, colorOf(f), 0.1, 0.35);
  }
}

/** Moves a caught fish towards a mouth. True once it is in. */
export function pullIn(by: Fish, f: Morsel, dt: number): boolean {
  f.caught = (f.caught ?? 0) + dt / 0.15;
  by.want = 1;
  const e = Math.min(1, f.caught) ** 2;
  const m = mouthAt(by, new THREE.Vector3(), 0.86);
  f.root.position.set(f.from.x + (m.x - f.from.x) * e, f.from.y + (m.y - f.from.y) * e, 0);
  f.shown = f.size * (1 - e * 0.72);
  return f.caught >= 1;
}
/** Pulls a caught fish into your mouth, then shuts it. */
export function drawIn(w: World, f: Prey | Predator, dt: number): void {
  if (pullIn(w.you, f, dt)) swallow(w, f);
}

/** How a bite looks, whoever takes it. */
export function crunch(w: Pick<World, 'place'>, by: Fish, color: string, big: boolean): void {
  const m = mouthAt(by, new THREE.Vector3(), 0.95);
  w.place.burst(m.x, m.y, color, big ? 70 : 34, big ? 7 : 4.8);
  by.gape.value *= 0.3;
  by.shut = 0.13;
  by.chomp = by.flash = 1;
}
/** How your own bite feels on top of that. */
export function relish(w: World, color: string, big: boolean): void {
  crunch(w, w.you, color, big);
  w.yourLamp.color.set(color);
  w.hold = big ? 0.09 : 0.045;
  w.kick = big ? 0.2 : 0.08;
  if (big) sound.play('chomp');
  else sound.play(biteFor(Math.random()), { pitch: bitePitch(w.you.size) });
}

function swallow(w: World, f: Prey | Predator): void {
  const { you } = w;
  const big = isPredator(f) || f.size > you.size * 0.9;
  relish(w, colorOf(f), big);
  // For the same reason small bites do not stop or shake the picture there.
  if (w.sizesAt && !big) w.hold = w.kick = 0;
  w.eaten++;
  if (w.own.heal && w.eaten % HEAL_EVERY === 0 && w.hearts < maxHearts(w)) {
    w.hearts++;
    w.say('A life back!');
  }
  if (!isPredator(f)) {
    const robbed = w.sizesAt ? w.predators.find((h) => h.quarry === f) : undefined;
    if (robbed) {
      robbed.quarry = undefined;
      robbed.fed = MISSED;
      w.say('You stole its meal!');
    }
    gain(w, w.sizesAt ? worth(f.size, MEAL) * (f.treat?.times ?? 1) * (robbed ? STOLEN : 1) * (w.feast ?? 1) : f.size > you.size * 0.9 ? 2 : 1);
    if (f.page) w.met?.(f.page);
    // In the open sea it is gone, and the water sends another one later.
    if (f.treat || w.sizesAt) {
      f.gone = true;
      f.caught = null;
      f.root.visible = false;
      if (f.lamp) setLamp(f.lamp, 0, 0);
    } else placePrey(w, f);
    return;
  }
  f.caught = null;
  f.away = 25;
  f.frozen = 0;
  f.eaten = true;
  f.root.position.set(f.home.x, f.home.y, 0);
  f.root.visible = false;
  if (f.lamp) setLamp(f.lamp, 0, 0);
  w.say(f.statue ? 'One stone hunter down!' : f.marked ? 'One marked fish down!' : 'You ate a predator!');
  gain(w, w.sizesAt ? worth(f.size, HUNTER) * (w.feast ?? 1) : 5);
  f.quarry = undefined;
  if (f.page) w.met?.(f.page);
}

/** Seconds you get to see yourself grow. */
const GREW = 1;
function celebrate(w: World): void {
  sound.play('grow');
  w.grew = GREW;
  w.safe = Math.max(w.safe, GREW + 0.3);
  w.kick = 0.16;
  bloom(w.place, w.you, w.place.biome.aura);
}

export function gain(w: World, points: number): void {
  w.points = fedTo(w.points, points * (1 + w.own.appetite * 0.25), w.most !== undefined && w.most < w.level.full ? w.level.points![w.most - 1] : undefined);
  while (w.step < w.level.full && w.points >= (w.level.points?.[w.step] ?? pointsFor(w.step + 1))) {
    w.step++;
    w.you.size = sizeOf(w.step, w.level.sizes);
    w.pending++;
    celebrate(w);
  }
  w.changed();
}
