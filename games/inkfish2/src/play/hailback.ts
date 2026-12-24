import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeShell } from '../engine/ice';
import { pose } from '../engine/fish';
import type { Place } from '../engine/place';
import type { LevelDef } from '../levels/types';
import { bodyRadius } from '../logic/growth';
import { arenaOf, cracks, DEEPEST, SHALLOWEST } from '../logic/hailback';
import { bites, makeBeast, PATIENCE, type Giant } from './giant';
import { breakIce } from './ice';
import type { Icicles } from './icicles';
import { bitten, isFull, keepOut, type World } from './world';

/** The Hailback charges at you in a straight line. Icicles freeze it as it passes below them; then a dash knocks the ice off its back. */
type Mood = 'away' | 'circle' | 'aim' | 'charge' | 'dazed' | 'frozen' | 'free';
const TIMES: Readonly<Record<Mood, number>> = { away: 0, circle: 2.4, aim: 1.2, charge: 1.7, dazed: 1.2, frozen: 7, free: 0 };
const SIZE = 3;
const CHARGE_SPEED = 17;
/** It stops following you a moment before it goes: that is your chance to move. */
const LOCKED = 0.35;
/** Icicles this near its head come down. */
const SHAKES = 2.6;
/** Its body as an oval: half as long and half as tall as this, for size 1. */
const LONG = 1.75;
const TALL = 0.62;
const APART = 13;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CRYSTAL = '#6df0e6';
const FRIENDLY = '#6dffe0';

export function makeHailback(place: Place, level: LevelDef, icicles: Icicles | undefined): Giant {
  const arena = arenaOf(level, place.field);
  const f = makeBeast(place, SIZE, arena.right, -6);
  const shell = makeShell(place.group);
  const line = new THREE.Vector2(1, 0);
  const q = f.root.position;
  let mood: Mood = 'away';
  let left = 0;
  let hits = 0;
  const go = (next: Mood, seconds = TIMES[next]): void => {
    mood = next;
    left = seconds;
    if (next === 'aim') sound.play('growl');
    if (next === 'charge') sound.play('charge');
  };
  const inside = (x: number): number => THREE.MathUtils.clamp(x, arena.left, arena.right);

  const circle = (w: World, dt: number, t: number): void => {
    const p = w.you.root.position;
    let side = Math.sign(q.x - p.x) || 1;
    // No room behind you on this side: it comes round to the other.
    if (Math.abs(inside(p.x + side * APART) - p.x) < APART * 0.6) side = -side;
    const tx = inside(p.x + side * APART);
    const ty = THREE.MathUtils.clamp(p.y + Math.sin(t * 0.9) * 2, DEEPEST, SHALLOWEST);
    f.v.set(THREE.MathUtils.clamp((tx - q.x) * 1.4, -11, 11), THREE.MathUtils.clamp((ty - q.y) * 1.2, -5, 5));
    f.dir = Math.sign(p.x - q.x) || f.dir;
    q.x += f.v.x * dt;
    q.y += f.v.y * dt;
    keepOut(w, f, true);
    if (left <= 0 && (Math.abs(tx - q.x) < 3 || left < -PATIENCE)) go('aim');
  };
  const aim = (w: World): void => {
    const p = w.you.root.position;
    f.v.set(0, 0);
    f.flash = 1;
    f.want = 0.8;
    // It is too heavy to charge steeply.
    if (left > LOCKED) line.set(p.x - q.x, THREE.MathUtils.clamp(p.y, DEEPEST, SHALLOWEST + 3) - q.y).normalize();
    f.dir = Math.sign(line.x) || f.dir;
    if (left <= 0) go('charge');
  };
  const charge = (w: World, dt: number, home: () => void): void => {
    f.want = 1;
    f.v.copy(line).multiplyScalar(CHARGE_SPEED);
    q.x += f.v.x * dt;
    q.y += f.v.y * dt;
    const head = q.x + f.dir * SIZE * 1.4;
    icicles?.shake(head, q.y, SHAKES);
    if (q.y > w.level.surface - 4) breakIce(w, head, 3);
    if (bites(w, f, 0.8)) {
      bitten(w, f, home);
      if (mood === 'charge') go('circle');
    } else if (place.field.solid(head, q.y) < 0.4 || q.x < arena.left - 1 || q.x > arena.right + 1) {
      w.kick = Math.max(w.kick, 0.25);
      sound.play('knock', { pitch: 0.6 });
      go('dazed');
    } else if (left <= 0) go('circle');
  };
  /** Your blow on the block of ice. */
  const blow = (w: World): void => {
    const { you } = w;
    const p = you.root.position;
    const r = bodyRadius(you.size);
    const [dx, dy] = [(p.x - q.x) / (SIZE * LONG + r), (p.y - q.y) / (SIZE * TALL + r)];
    const d = Math.hypot(dx, dy);
    if (d > 1 || w.air > 0) return;
    if (!cracks(mood === 'frozen', you.v.length())) {
      // The ice is solid: you slide off it.
      p.x += (dx / (d || 1)) * (1 - d) * 2;
      p.y += (dy / (d || 1)) * (1 - d) * 2;
      if (you.v.length() > 3) w.say('Dash into the ice!');
      return;
    }
    hits++;
    const out = Math.sign(p.x - q.x) || 1;
    you.v.set(out * 9, 3);
    you.chomp = you.flash = 1;
    place.burst(q.x, q.y + 1.5, CRYSTAL, 130, 11, 1.8);
    place.burst(q.x, q.y, '#ffffff', 60, 8, 1.4);
    sound.play('shatter', { pitch: 0.85 });
    w.hold = 0.1;
    w.kick = 0.45;
    w.safe = Math.max(w.safe, 1.2);
    w.changed();
    const goal = w.level.goal;
    if (goal.kind === 'giant' && hits >= goal.hits) {
      w.say('The ice is off its back. The Hailback is free!', 5);
      f.mark.value.set(FRIENDLY);
      f.lamp?.color.set(FRIENDLY);
      go('free');
      return;
    }
    w.say(hits === 1 ? 'Ice falls off its back! Again!' : 'One more to go!');
    f.stun = 1.4;
    go('dazed', 1.8);
  };

  return {
    fish: f,
    get hits() {
      return hits;
    },
    get frozen() {
      return mood === 'frozen';
    },
    reset() {
      if (mood === 'away' || mood === 'free') return;
      const start = level.start[0];
      q.set(Math.abs(arena.left - start) > Math.abs(arena.right - start) ? arena.left : arena.right, -6, 0);
      go('circle', 5);
    },
    /** An icicle fell on it. */
    strike(w, x, y) {
      if (mood !== 'charge' || Math.abs(x - q.x) > SIZE * LONG || Math.abs(y - q.y) > SIZE * TALL + 0.6) return false;
      go('frozen');
      f.stun = TIMES.frozen;
      f.v.set(0, 0);
      place.burst(q.x, q.y, '#bff0ff', 120, 9, 1.6);
      sound.play('shatter', { pitch: 1.3 });
      w.kick = 0.3;
      w.say('Frozen! Dash into it!', 4);
      return true;
    },
    step(w, dt, t, home) {
      left -= dt;
      const p = w.you.root.position;
      if (mood === 'away' && isFull(w) && !w.pending) {
        q.x = p.x - arena.left > arena.right - p.x ? arena.left : arena.right;
        w.say('Here comes the Hailback! Keep the icicles between you and it.', 5);
        go('circle', 3.5);
      }
      f.root.visible = mood !== 'away';
      if (f.lamp && mood === 'away') f.lamp.power = 0;
      else if (f.lamp) f.lamp.power = 3;
      if (mood === 'circle') circle(w, dt, t);
      else if (mood === 'aim') aim(w);
      else if (mood === 'charge') charge(w, dt, home);
      else if (mood === 'dazed') {
        f.v.set(0, 0);
        if (left <= 0) go('circle');
      } else if (mood === 'frozen') {
        blow(w);
        if (mood === 'frozen' && left <= 0) {
          place.burst(q.x, q.y, '#dff8ff', 70, 7);
          w.say('It thawed! Get it under the icicles again.');
          go('circle');
        }
      } else if (mood === 'free') {
        f.dir = p.x > (arena.left + arena.right) / 2 ? -1 : 1;
        f.v.set(f.dir * 3, 0.2);
        q.x = inside(q.x + f.v.x * dt);
        q.y += (SHALLOWEST - 1 - q.y) * dt * 0.4;
      }
      pose(f, dt);
      shell.visible = mood === 'frozen';
      if (!shell.visible) return;
      shell.position.set(q.x + (left < 1.5 && !CALM ? Math.sin(t * 60) * 0.07 : 0), q.y, 0);
      shell.rotation.y = f.root.rotation.y;
      shell.scale.setScalar(f.shown);
    },
  };
}
