import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeShell } from '../engine/ice';
import { pose } from '../engine/fish';
import type { Place } from '../engine/place';
import type { LevelDef } from '../levels/types';
import { bodyRadius } from '../logic/growth';
import { arenaOf, cracks, SHALLOWEST } from '../logic/hailback';
import { makeCharger, type ChargerMood } from './charger';
import { makeBeast, type Giant } from './giant';
import { breakIce } from './ice';
import type { Icicles } from './icicles';
import { isFull, type World } from './world';

/** The Hailback charges at you in a straight line. Icicles freeze it as it passes below them; then a dash knocks the ice off its back. */
type Mood = 'away' | 'fight' | 'frozen' | 'free';
const TIMES: Readonly<Record<Mood, number>> = { away: 0, fight: 0, frozen: 7, free: 0 };
const SIZE = 3;
/** Icicles this near its head come down. */
const SHAKES = 2.6;
/** Its body as an oval: half as long and half as tall as this, for size 1. */
const LONG = 1.75;
const TALL = 0.62;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CRYSTAL = '#6df0e6';
const FRIENDLY = '#6dffe0';

export function makeHailback(place: Place, level: LevelDef, icicles: Icicles | undefined): Giant {
  const arena = arenaOf(level, place.field);
  const f = makeBeast(place, SIZE, arena.right, -6);
  const shell = makeShell(place.group);
  const q = f.root.position;
  let mood: Mood = 'away';
  let left = 0;
  let hits = 0;
  // An icicle that comes down on it ends the charge: `strike` below.
  const charger = makeCharger(place, f, arena, (w, head) => {
    icicles?.shake(head, q.y, SHAKES);
    if (q.y > w.level.surface - 4) breakIce(w, head, 3);
  });
  const go = (next: Mood, seconds = TIMES[next]): void => {
    mood = next;
    left = seconds;
  };
  const fight = (next: ChargerMood, seconds?: number): void => {
    mood = 'fight';
    charger.go(next, seconds);
  };
  const inside = (x: number): number => THREE.MathUtils.clamp(x, arena.left, arena.right);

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
      f.stun = 0;
      go('free');
      return;
    }
    w.say(hits === 1 ? 'Ice falls off its back! Again!' : 'One more to go!');
    f.stun = 1.4;
    fight('dazed', 1.8);
  };

  return {
    fish: f,
    get hits() {
      return hits;
    },
    get frozen() {
      return mood === 'frozen';
    },
    /** An icicle fell on it. */
    strike(w, x, y) {
      if (mood !== 'fight' || charger.mood !== 'charge' || Math.abs(x - q.x) > SIZE * LONG || Math.abs(y - q.y) > SIZE * TALL + 0.6) return false;
      go('frozen');
      f.stun = TIMES.frozen;
      f.v.set(0, 0);
      place.burst(q.x, q.y, '#bff0ff', 120, 9, 1.6);
      sound.play('shatter', { pitch: 1.3 });
      w.kick = 0.3;
      w.say('Frozen! Dash into it!', 4);
      return true;
    },
    step(w, dt, t, lose) {
      left -= dt;
      const p = w.you.root.position;
      if (mood === 'away' && isFull(w) && !w.pending) {
        q.x = p.x - arena.left > arena.right - p.x ? arena.left : arena.right;
        w.say('Here comes the Hailback! Keep the icicles between you and it.', 5);
        fight('circle', 3.5);
      }
      f.root.visible = mood !== 'away';
      if (f.lamp && mood === 'away') f.lamp.power = 0;
      else if (f.lamp) f.lamp.power = 3;
      if (mood === 'fight') charger.step(w, dt, t, lose);
      else if (mood === 'frozen') {
        blow(w);
        if (mood === 'frozen' && left <= 0) {
          place.burst(q.x, q.y, '#dff8ff', 70, 7);
          w.say('It thawed! Get it under the icicles again.');
          fight('circle');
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
