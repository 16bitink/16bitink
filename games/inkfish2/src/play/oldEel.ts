import * as THREE from 'three';
import { sound } from '../audio/sound';
import { mouthAt, point, pose } from '../engine/fish';
import type { Place } from '../engine/place';
import type { Hole } from '../levels/field';
import { inMouth, pickDen, REACH } from '../logic/oldEel';
import { EYE_BACK, slide, snaps } from './eel';
import { makeBeast, type Giant } from './giant';
import { smash } from './you';
import { bitten, isFull, setLamp, type World } from './world';

/** The Old Eel strikes from its holes, straight at you. Only its own root knots stop it: biting one hurts. */
type Mood = 'away' | 'lurk' | 'aim' | 'strike' | 'hold' | 'dazed' | 'back' | 'gone';
const SIZE = 3.2;
const DEEP = -6;
const PEEK = 0.4;
const AIM = 1.5;
/** It stops following you a moment before it goes: that is your chance to move. */
const LOCKED = 0.4;
const STRIKE_SPEED = 21;
const DAZED = 2.6;
const LURK = 1.6;
const EYE = '#ffb02a';

export function makeOldEel(place: Place): Giant {
  const holes = place.field.holes.filter((h) => h.eel.old);
  const f = makeBeast(place, SIZE, holes[0]?.x ?? 0, holes[0]?.y ?? 0);
  const eye = place.lamp(0, 0, 1, EYE, 0, 0, { shine: 0.9 });
  const line = new THREE.Vector2(1, 0);
  let mood: Mood = 'away';
  let hole: Hole | undefined = holes[0];
  let left = 0;
  let out = DEEP;
  let hits = 0;
  const go = (next: Mood, seconds = 0): void => {
    mood = next;
    left = seconds;
  };
  const aimAt = (p: THREE.Vector3): void => {
    if (hole) line.set(p.x - hole.x, p.y - hole.y).normalize();
  };
  const strike = (w: World, dt: number, home: () => void): void => {
    f.want = 1;
    out += STRIKE_SPEED * dt;
    const m = mouthAt(f, new THREE.Vector3(), 0.9);
    const knot = inMouth(w.doors.filter((d) => !d.broken && d.look === 'knot'), m.x, m.y);
    if (knot) {
      smash(w, knot);
      hits++;
      w.kick = 0.45;
      f.stun = DAZED;
      f.chomp = 1;
      const goal = w.level.goal;
      w.say(goal.kind === 'giant' && hits >= goal.hits ? 'It has had enough!' : hits === 1 ? 'It bit its own root! Again!' : 'Right in the root!');
      go('dazed', DAZED);
    } else if (snaps(w, f, line.x, line.y, 0.9)) {
      // First the mood: a bite that sends you home also resets it.
      go('hold', 0.5);
      bitten(w, f, home);
    } else if (out >= REACH || w.place.field.solid(m.x, m.y) < -0.3) {
      f.shut = 1;
      f.chomp = 1;
      w.kick = Math.max(w.kick, 0.12);
      go('hold', 0.35);
    }
  };
  const think = (w: World, dt: number, home: () => void): void => {
    const p = w.you.root.position;
    const goal = w.level.goal;
    const beaten = goal.kind === 'giant' && hits >= goal.hits;
    if (mood === 'away' && isFull(w) && !w.pending) {
      w.say('The Old Eel is awake! Keep a root knot between you and it.', 5);
      go('lurk', 3);
    } else if (mood === 'lurk' && left <= 0) {
      const next = pickDen(holes, place.field.solid, p.x, p.y, hole);
      if (!next) return void (left = 0.4);
      hole = next;
      out = -3;
      aimAt(p);
      sound.play('growl');
      go('aim', AIM);
    } else if (mood === 'aim') {
      out += (PEEK - out) * Math.min(1, dt * 5);
      f.flash = 1;
      f.want = 0.5;
      if (left > LOCKED) aimAt(p);
      if (left <= 0) {
        sound.play('charge');
        go('strike');
      }
    } else if (mood === 'strike') strike(w, dt, home);
    else if ((mood === 'hold' || mood === 'dazed') && left <= 0) go('back');
    else if (mood === 'back') {
      out -= dt * 8;
      if (out <= DEEP) go(beaten ? 'gone' : 'lurk', LURK);
    }
  };
  return {
    fish: f,
    get hits() {
      return hits;
    },
    reset() {
      if (mood === 'away' || mood === 'gone') return;
      out = DEEP;
      go('lurk', 4);
    },
    step(w, dt, _t, home) {
      left -= dt;
      think(w, dt, home);
      f.root.visible = !['away', 'lurk', 'gone'].includes(mood);
      f.v.set(mood === 'strike' ? 10 : 1.5, 0);
      pose(f, dt);
      point(f, line.x, line.y);
      if (hole) slide(f, hole.x, hole.y, line.x, line.y, out);
      const lit = mood === 'aim' ? 1 : mood === 'strike' ? 0.6 : 0;
      const at = out - EYE_BACK * SIZE;
      if (hole) eye.p.set(hole.x + line.x * at, hole.y + line.y * at, 1.6);
      setLamp(eye, eye.power + (lit * 6 - eye.power) * Math.min(1, dt * 10), eye.halo + (lit * 4.5 - eye.halo) * Math.min(1, dt * 10));
      if (f.lamp) setLamp(f.lamp, f.root.visible ? 2 : 0, f.root.visible ? 3 : 0);
    },
  };
}
