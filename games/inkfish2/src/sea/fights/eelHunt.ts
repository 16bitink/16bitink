/** The Old Eel of the open sea: while its head strikes at you from one hole, its tail hangs out of another. Find the tail and bite it. */
import * as THREE from 'three';
import { sound } from '../../audio/sound';
import { makeFish, mouthAt, point, pose } from '../../engine/fish';
import type { Place } from '../../engine/place';
import type { Hole } from '../../levels/field';
import { pickDen, REACH } from '../../logic/oldEel';
import { pickTail, ROOM } from '../../logic/seaFights';
import { EYE, EYE_BACK, slide, snaps } from '../../play/eel';
import { makeBeast, type Giant } from '../../play/giant';
import { bitten, setLamp, type World } from '../../play/world';

const SIZE = 3.8;
const GOLD = '#ffd23a';
const DEEP = -6;
const PEEK = 0.4;
/** How far its tail hangs out, and how fast it comes and goes. */
const TAIL = 4.4;
const HIDDEN = -1.5;
const TAIL_SPEED = 7;
/** Half its length, for size 1. */
const HALF = 1.95;
const AIM = 1.5;
/** It stops following you a moment before it goes: that is your chance to move. */
const LOCKED = 0.4;
const STRIKE_SPEED = 21;
const LURK = 2.2;
/** After a bite it needs this long. */
const HURTS = 2.4;
/** From this near it notices you, and pulls its tail away once more after every bite. */
const NOTICES = 6;
const TOUCH = 0.9;

type Mood = 'lurk' | 'aim' | 'strike' | 'hold' | 'back' | 'done';

export function makeEelHunt(place: Place, count: number): Giant {
  const holes = place.field.holes.filter((h) => h.eel.old);
  const f = makeBeast(place, SIZE, holes[0]!.x, holes[0]!.y);
  const tail = makeFish(place.group, 'eel', 'eel', SIZE);
  tail.mark.value.set(GOLD);
  tail.base = 4;
  const lamp = place.lamp(0, 0, 0.9, GOLD, 0, 0, { shine: 0.9, behind: 2 });
  const eye = place.lamp(0, 0, 1, EYE, 0, 0, { shine: 0.9 });
  const line = new THREE.Vector2(1, 0);
  let mood: Mood = 'lurk';
  let left = 2.5;
  let hole: Hole = holes[0]!;
  let out = DEEP;
  let hits = 0;
  let den: Hole | undefined;
  let tailOut = HIDDEN;
  let tailHides = 1;
  let pulls = 0;
  let begun = false;
  const go = (next: Mood, seconds = 0): void => {
    mood = next;
    left = seconds;
  };
  const aimAt = (p: THREE.Vector3): void => void line.set(p.x - hole.x, p.y - hole.y).normalize();

  function head(w: World, dt: number, lose: () => void): void {
    const p = w.you.root.position;
    left -= dt;
    if (mood === 'lurk' && left <= 0) {
      const next = pickDen(holes.filter((h) => h !== den), place.field.solid, p.x, p.y, hole, ROOM);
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
      if (left > 0) return;
      sound.play('charge');
      go('strike');
    } else if (mood === 'strike') {
      f.want = 1;
      out += STRIKE_SPEED * dt;
      const m = mouthAt(f, new THREE.Vector3(), 0.9);
      if (snaps(w, f, line.x, line.y, 0.9)) {
        bitten(w, f, lose);
        go('hold', 0.5);
      } else if (out >= REACH * ROOM || place.field.solid(m.x, m.y) < -0.3) {
        f.shut = f.chomp = 1;
        go('hold', 0.35);
      }
    } else if (mood === 'hold' && left <= 0) go('back');
    else if (mood === 'back') {
      out -= dt * 8;
      if (out <= DEEP) go('lurk', LURK);
    }
  }

  function bite(w: World): void {
    const { you } = w;
    hits++;
    pulls = hits;
    you.chomp = 1;
    place.burst(lamp.p.x, lamp.p.y, GOLD, 120, 10, 1.7);
    place.ring(lamp.p.x, lamp.p.y, GOLD, 7);
    sound.play('chomp', { pitch: 0.7 });
    sound.play('growl', { pitch: 1.6 });
    w.hold = 0.1;
    w.kick = 0.4;
    w.safe = Math.max(w.safe, 1.5);
    w.changed();
    if (hits >= count) {
      // The whole eel slips out of the hole you bit it in.
      hole = den!;
      line.set(hole.ux, hole.uy);
      out = SIZE;
      go('done');
      return;
    }
    w.say(hits === 1 ? 'Ouch! Its tail slips away. Look for the glow!' : 'Once more! It is getting nervous.');
    if (mood !== 'lurk') go('back');
    left = Math.max(left, HURTS);
    tailHides = HURTS;
  }
  function wag(w: World, dt: number): void {
    const p = w.you.root.position;
    tailHides -= dt;
    if (tailHides > 0) {
      tailOut = Math.max(HIDDEN, tailOut - TAIL_SPEED * 2 * dt);
      if (tailOut <= HIDDEN) tail.root.visible = false;
      return;
    }
    if (!tail.root.visible) {
      den = pickTail(holes.filter((h) => h !== hole || mood === 'lurk'), p.x, p.y, den) as Hole | undefined;
      if (!den) return;
      tail.root.visible = true;
      tailOut = HIDDEN;
    }
    tailOut = Math.min(TAIL, tailOut + TAIL_SPEED * dt);
    const { x, y, ux, uy } = den!;
    const along = THREE.MathUtils.clamp((p.x - x) * ux + (p.y - y) * uy, 0, tailOut);
    const far = Math.hypot(p.x - x - ux * along, p.y - y - uy * along);
    if (pulls > 0 && far < NOTICES + w.you.size * 0.5 && tailOut > 1) {
      pulls--;
      tailHides = 0.9;
      sound.play('dash', { pitch: 0.7 });
      place.burst(x, y, GOLD, 40, 6, 1.2);
      w.say('It pulled its tail away! Follow the glow.');
    } else if (w.air <= 0 && far < TOUCH + w.you.size * 0.7) bite(w);
  }

  return {
    fish: f,
    long: HALF * SIZE,
    get hits() {
      return hits;
    },
    target: () => (den && tail.root.visible ? [[den.x + den.ux * 2, den.y + den.uy * 2]] : []),
    step(w, dt, _t, lose) {
      if (!begun) {
        begun = true;
        tail.root.visible = false;
        w.say('The Old Eel is awake! Its head bites. Find its glowing tail!', 6);
      }
      head(w, dt, lose);
      if (mood !== 'done') wag(w, dt);
      f.root.visible = mood !== 'lurk';
      f.v.set(mood === 'strike' ? 10 : 1.5, 0);
      pose(f, dt);
      point(f, line.x, line.y);
      slide(f, hole.x, hole.y, line.x, line.y, out);
      const lit = mood === 'aim' ? 1 : mood === 'strike' ? 0.6 : 0;
      const at = out - EYE_BACK * SIZE;
      eye.p.set(hole.x + line.x * at, hole.y + line.y * at, 1.6);
      setLamp(eye, eye.power + (lit * 6 - eye.power) * Math.min(1, dt * 10), eye.halo + (lit * 4.5 - eye.halo) * Math.min(1, dt * 10));
      if (f.lamp) setLamp(f.lamp, f.root.visible ? 2 : 0, f.root.visible ? 3 : 0);
      const shows = den && tail.root.visible;
      setLamp(lamp, shows ? 5 : 0, shows ? 4.5 : 0);
      if (!shows || !den) return;
      // It wags like mad.
      tail.v.set(7, 0);
      pose(tail, dt);
      point(tail, -den.ux, -den.uy);
      const middle = tailOut - HALF * SIZE;
      tail.root.position.set(den.x + den.ux * middle, den.y + den.uy * middle, 0);
      lamp.p.set(den.x + den.ux * tailOut * 0.7, den.y + den.uy * tailOut * 0.7, 1.2);
    },
  };
}
