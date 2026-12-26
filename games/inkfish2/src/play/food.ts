import * as THREE from 'three';
import { sound } from '../audio/sound';
import { mouthAt, type Fish } from '../engine/fish';
import { pushOffCrystals } from '../levels/push';
import { biteFor, bitePitch } from '../logic/soundbook';
import { IN_PLACE } from '../logic/aside';
import { CALM, fleeSpeed, nerveAfter, shyness, startles, TEMPERS } from '../logic/flee';
import { canEat, pointsFor, sizeOf } from '../logic/growth';
import { bloom } from './bloom';
import { ceilingAt } from './ice';
import { crystalAt, freeWater, maxHearts, setLamp, unstick, type Predator, type Prey, type World } from './world';

/** Farther from you than this, small fish move to somewhere closer. */
const FAR = 25;
const HEAL_EVERY = 8;
const colorOf = (f: Morsel): string => f.color;
const isPredator = (f: Morsel): f is Predator => 'home' in f;
const between = (a: number, b: number): number => a + Math.random() * (b - a);

/** Anything a mouth can take: a fish, or a crab. */
export type Morsel = Pick<Fish, 'root' | 'size' | 'shown' | 'caught' | 'from' | 'color' | 'stun'>;

export const edible = (w: World, f: Morsel): boolean =>
  canEat(f.size, w.you.size, w.own) || (isPredator(f) && f.frozen > 0) || (f.stun > 0 && f.size < w.you.size * 1.2);

/** Prey appear just out of sight, never inside rock. About one in five is a bit bigger than you, a meal for strong jaws. */
export function placePrey(w: World, f: Prey, near = 9, far = 19): void {
  const p = w.you.root.position;
  f.size = Math.random() < 0.2 ? w.you.size * between(1.05, 1.13) : Math.max(0.17, w.you.size * between(0.35, 0.78));
  f.caught = null;
  f.stun = 0;
  f.nerve = CALM;
  f.aside = IN_PLACE;
  f.dread.value = edible(w, f) ? 0 : 1;
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * 6.28;
    const r = between(near, far + i * 0.2);
    const x = p.x + Math.cos(a) * r;
    const y = p.y + Math.sin(a) * r * 0.7;
    if (!freeWater(w, x, y, 0.5 + f.size)) continue;
    f.root.position.set(x, y, 0);
    break;
  }
  f.dir = Math.random() < 0.5 ? -1 : 1;
  f.speed = between(0.9, 1.9);
  f.shown = 0.01;
  f.root.scale.setScalar(f.shown);
}

/** Away from you, or along the rock when it is in the way. False while it is calm. */
function flee(w: World, f: Prey, dt: number, gap: number): boolean {
  const temper = TEMPERS[w.level.biome ?? 'reef'];
  const scared = w.steering && w.air <= 0 && !w.iced && f.stun <= 0 && edible(w, f) && startles({ gap, size: w.you.size, speed: w.you.v.length(), shy: shyness(w.level.number, w.level.goal.kind === 'escape'), own: w.own }, temper);
  f.nerve = nerveAfter(f.nerve, dt, scared, temper);
  const pace = fleeSpeed(f.nerve, temper);
  if (!pace) return false;
  const q = f.root.position;
  const p = w.you.root.position;
  const [x, y] = [(q.x - p.x) / (gap || 1), (q.y - p.y) / (gap || 1)];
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
  if (d > FAR) placePrey(w, f, 13, 20);
  f.v.set(f.dir * f.speed, Math.sin(t * 0.8 + f.bob) * 0.5);
  if (w.own.glow && edible(w, f) && d < 5 + w.own.glow * 2 && d > 1) {
    f.v.x += ((p.x - q.x) / d) * 1.1;
    f.v.y += ((p.y - q.y) / d) * 1.1;
    if (Math.abs(p.x - q.x) > 1) f.dir = Math.sign(p.x - q.x);
  }
  const nose = q.x + f.dir * (0.9 + f.size);
  if (flee(w, f, dt, d)) f.want = 0;
  else if (w.place.field.solid(nose, q.y) < 0.25 || crystalAt(w, nose, q.y)) f.dir *= -1;
  q.z += ((f.aside.gives > 0 ? -1.4 * f.size - w.you.size : 0) - q.z) * Math.min(1, dt * 6);
  q.x += f.v.x * dt;
  q.y = Math.min(ceilingAt(w, q.x, 0.2 + f.size * 0.7, 0.6), q.y + f.v.y * dt);
  pushOffCrystals(w.doors, q, 0, 0, 0.2 + f.size * 0.7);
  unstick(w, q, 0, 0, 0.2 + f.size * 0.7);
}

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
  you.v.x += (q.x - p.x) * 3;
  you.v.y += (q.y - p.y) * 3;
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
  relish(w, colorOf(f), isPredator(f) || f.size > you.size * 0.9);
  w.eaten++;
  if (w.own.heal && w.eaten % HEAL_EVERY === 0 && w.hearts < maxHearts(w)) {
    w.hearts++;
    w.say('A life back!');
  }
  if (!isPredator(f)) {
    gain(w, f.size > you.size * 0.9 ? 2 : 1);
    placePrey(w, f);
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
  gain(w, 5);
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
  w.points += points * (1 + w.own.appetite * 0.25);
  while (w.step < w.level.full && w.points >= pointsFor(w.step + 1)) {
    w.step++;
    w.you.size = sizeOf(w.step);
    w.pending++;
    celebrate(w);
  }
  w.changed();
}
