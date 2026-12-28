/** The Warden of the open sea: it sucks the water in, and you with it. Loosen the stones over its hall with their plates, and it swallows them instead. */
import * as THREE from 'three';
import { sound } from '../../audio/sound';
import { mouthAt, pose } from '../../engine/fish';
import type { Place } from '../../engine/place';
import { makePlate } from '../../engine/stone';
import type { LevelDef, Point } from '../../levels/types';
import { pullAt } from '../../logic/seaFights';
import { bites, makeBeast, type Giant } from '../../play/giant';
import { bitten, keepOut, setLamp, unstick, type Door, type World } from '../../play/world';
import type { Lair } from '../lairs';

const AQUA = '#46ffe8';
const GOLD = '#ffc85a';
const DUST = '#cdbb94';
type Mood = 'drift' | 'warn' | 'inhale' | 'choke' | 'done';
const TIMES: Readonly<Record<Mood, number>> = { drift: 3.2, warn: 1.4, inhale: 5, choke: 3, done: 0 };
/** How hard it draws at first, and what each stone adds. A full-grown fish swims about ten. */
const PULL = 4.6;
const HARDER = 0.8;
const TOUCH = 1.1;
/** A loose stone flies this fast at the end, and is swallowed from this near. */
const FASTEST = 24;
const GULP = 1.5;
const APART = 15;

interface Stone { readonly door: Door; readonly plate: ReturnType<typeof makePlate>; readonly at: Point; readonly lamp: ReturnType<Place['lamp']>; state: 'hangs' | 'loose' | 'flies' | 'eaten'; speed: number }
export interface StoneFeast extends Giant { ready(): readonly Point[] }

export function makeStoneFeast(place: Place, level: LevelDef, { arena, size = 3.5 }: Lair): StoneFeast {
  const f = makeBeast(place, size, arena.right, arena.low);
  const q = f.root.position;
  const mouth = new THREE.Vector3();
  let stones: readonly Stone[] | undefined;
  let mood: Mood = 'drift';
  let left = 4;
  let hits = 0;
  let begun = false;
  let flow = 0;
  let rush = 0;
  const go = (next: Mood): void => {
    mood = next;
    left = TIMES[next];
    if (next === 'warn') sound.play('growl', { pitch: 0.8 });
    if (next === 'inhale') sound.play('charge', { pitch: 0.6 });
  };
  const gather = (w: World): readonly Stone[] => w.doors.filter((d) => d.look === 'block').map((door, i) => {
    const at = level.drops![i]!.plate;
    return { door, at, plate: makePlate(place.group, ...at), lamp: place.lamp(...at, 0.3, AQUA, 2, 2.2, { shine: 0.5, behind: 1.6 }), state: 'hangs', speed: 0 };
  });
  const ready = (): readonly Point[] => (stones?.some((s) => s.state === 'loose' || s.state === 'flies') ? [] : (stones ?? []).filter((s) => s.state === 'hangs').map((s) => s.at));

  /** It keeps away from you, at the other end of its hall, and always looks at you. */
  function drift(w: World, dt: number, t: number): void {
    const p = w.you.root.position;
    let side = Math.sign(q.x - p.x) || 1;
    if (p.x + side * APART * 0.6 > arena.right || p.x + side * APART * 0.6 < arena.left) side = -side;
    const x = THREE.MathUtils.clamp(p.x + side * APART, arena.left, arena.right);
    const y = THREE.MathUtils.clamp(p.y, arena.low, arena.high) + Math.sin(t * 0.8) * 0.5;
    const hurry = mood === 'drift' ? 1 : 0;
    f.v.x += (THREE.MathUtils.clamp(x - q.x, -6, 6) * hurry - f.v.x) * Math.min(1, dt * 1.6);
    f.v.y += (THREE.MathUtils.clamp(y - q.y, -2, 2) - f.v.y) * Math.min(1, dt * 1.6);
    f.dir = Math.sign(p.x - q.x) || f.dir;
    q.x += f.v.x * dt;
    q.y += f.v.y * dt;
    keepOut(w, f, true);
  }
  /** The water streams into its mouth. */
  function inhale(w: World, dt: number, lose: () => void): void {
    const p = w.you.root.position;
    f.want = 1;
    f.flash = Math.max(f.flash, 0.3);
    rush = Math.min(1, rush + dt * 1.5);
    for (flow += dt * 70; flow > 1; flow--) {
      const far = 5 + Math.random() * 20;
      const wide = (Math.random() - 0.5) * far * 0.9;
      const [x, y] = [mouth.x + f.dir * far, mouth.y + wide];
      if (place.field.solid(x, y) < 0.2) continue;
      const k = 1.9;
      place.spark(x, y, Math.random() * 0.8 - 0.2, (mouth.x - x) * k, (mouth.y - y) * k, Math.random() < 0.7 ? '#aef4ff' : GOLD, 0.1 + Math.random() * 0.14, 1);
    }
    if (w.air > 0) return;
    const [dx, dy] = [mouth.x - p.x, mouth.y - p.y];
    const pull = pullAt(Math.hypot(dx, dy), -dx * f.dir, PULL + hits * HARDER) * rush;
    const d = Math.hypot(dx, dy) || 1;
    p.x += (dx / d) * pull * dt;
    p.y += (dy / d) * pull * dt;
    unstick(w, p, 0, 0, w.you.size * 0.7);
    if (!bites(w, f, 0.8)) return;
    bitten(w, f, lose);
    w.say('It nearly swallowed you! Swim against the stream.');
    go('drift');
  }
  function swallow(w: World, s: Stone): void {
    s.state = 'eaten';
    s.door.mesh.visible = false;
    hits++;
    place.burst(mouth.x, mouth.y, DUST, 140, 11, 1.9);
    place.burst(q.x, q.y, '#ff9a3a', 60, 8, 1.4);
    sound.play('shatter', { pitch: 0.55 });
    f.chomp = f.flash = 1;
    w.hold = 0.1;
    w.kick = 0.5;
    w.changed();
    if (hits >= level.drops!.length) return go('done');
    f.stun = TIMES.choke;
    w.say(hits === 1 ? 'Gulp! It swallowed a stone. Now it draws harder!' : 'One stone to go!');
    go('choke');
  }
  function stepStone(w: World, s: Stone, dt: number, t: number): void {
    const p = w.you.root.position;
    const { position: m, rotation } = s.door.mesh;
    s.plate.lit.value += ((s.state === 'hangs' ? 0 : 1) - s.plate.lit.value) * Math.min(1, dt * 5);
    s.lamp.color.set(s.state === 'hangs' ? AQUA : GOLD);
    s.door.hit.value += ((s.state === 'loose' || s.state === 'flies' ? 1 : 0) - s.door.hit.value) * Math.min(1, dt * 6);
    setLamp(s.door.lamp, s.door.hit.value * 3, s.door.hit.value * 3);
    if (s.state === 'eaten') return setLamp(s.lamp, 0, 0);
    if (s.state === 'hangs') {
      if (mood === 'done' || w.air > 0 || Math.hypot(p.x - s.at[0], p.y - s.at[1]) > TOUCH + w.you.size) return;
      s.state = 'loose';
      place.ring(...s.at, GOLD, 3.4);
      sound.play('lantern');
      w.say('The stone is loose! Wait until the Warden sucks it in.', 4);
    } else if (s.state === 'loose') {
      rotation.z = Math.sin(t * 9) * 0.03;
      // One at a time: the others wait.
      if (mood !== 'inhale' || rush < 0.8 || stones!.some((o) => o.state === 'flies')) return;
      s.state = 'flies';
      s.door.broken = true;
    } else {
      s.speed = Math.min(FASTEST, s.speed + 15 * dt);
      const [dx, dy] = [mouth.x - m.x, mouth.y - m.y];
      const d = Math.hypot(dx, dy);
      const k = Math.min(1, (s.speed * dt) / (d || 1));
      m.x += dx * k;
      m.y += dy * k;
      rotation.z += dt * 2;
      s.door.lamp.p.set(m.x, m.y, 1.4);
      s.door.mesh.scale.setScalar(THREE.MathUtils.clamp(d / 5, 0.35, 1));
      if (d < GULP) swallow(w, s);
    }
  }

  return {
    fish: f,
    get hits() {
      return hits;
    },
    ready,
    target: ready,
    step(w, dt, t, lose) {
      stones ??= gather(w);
      const p = w.you.root.position;
      if (!begun) {
        begun = true;
        q.x = p.x - arena.left > arena.right - p.x ? arena.left : arena.right;
        w.say('The Warden wakes! It sucks in everything. Touch a plate and feed it a stone!', 6.5);
      }
      left -= dt;
      const busy = stones.some((s) => s.state === 'flies');
      if (mood !== 'inhale') rush = 0;
      if (mood === 'drift' || mood === 'warn') drift(w, dt, t);
      if (mood === 'warn') {
        f.flash = 1;
        f.want = 0.4;
      }
      mouthAt(f, mouth, 0.95);
      if (mood === 'inhale') inhale(w, dt, lose);
      if (left <= 0 && mood === 'drift') go('warn');
      else if (left <= 0 && mood === 'warn') go('inhale');
      else if (left <= 0 && ((mood === 'inhale' && !busy) || mood === 'choke')) go('drift');
      for (const s of stones) stepStone(w, s, dt, t);
      if (f.lamp) f.lamp.power = 3;
      pose(f, dt);
      if (mood === 'choke') f.root.rotation.z = Math.sin(t * 18) * 0.05 * Math.max(0, left / TIMES.choke);
      else f.root.rotation.z = 0;
    },
  };
}
