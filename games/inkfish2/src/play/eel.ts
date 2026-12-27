import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeFish, mouthAt, point, pose, type Fish } from '../engine/fish';
import type { Place } from '../engine/place';
import type { Hole } from '../levels/field';
import { BACK_SPEED, BESIDE, DEEP, DRAWN, EEL_SIZE as SIZE, HOLD, NOTICE, PEEK, REACH, REST, STRIKE_SPEED, WARNING, type EelMood as Mood } from '../logic/eel';
import { noticed } from '../logic/growth';
import { bitten, setLamp, type World } from './world';

/** A root eel lives in a hole. Its eyes light up, then it strikes in a straight line and slowly draws back: that is your moment. */
/** Nose to middle of the body, for a fish of size 1. */
const NOSE = 1.95;
/** From the nose back to the eye, for a fish of size 1. */
export const EYE_BACK = 0.3;
export const EYE = '#ffb02a';

export interface Eel { readonly fish: Fish; step(w: World, dt: number, lose: () => void): void }

/** Puts a fish in a line with its nose this far out. */
export function slide(f: Fish, x: number, y: number, ux: number, uy: number, out: number): void {
  const back = out - NOSE * f.shown;
  f.root.position.set(x + ux * back, y + uy * back, 0);
}
/** True when the front of the body touches you. */
export function snaps(w: World, f: Fish, ux: number, uy: number, reach: number): boolean {
  const m = mouthAt(f, new THREE.Vector3(), 0.95);
  const p = w.you.root.position;
  const along = Math.max(-f.size, Math.min(0, (p.x - m.x) * ux + (p.y - m.y) * uy));
  return w.safe <= 0 && w.air <= 0 && Math.hypot(p.x - m.x - ux * along, p.y - m.y - uy * along) < reach + w.you.size * 0.6;
}

export function makeEel(place: Place, hole: Hole): Eel {
  const { x, y, ux, uy } = hole;
  const reach = hole.eel.reach ?? REACH;
  const fish = makeFish(place.group, 'eel', 'eel', SIZE, '#c06bff');
  fish.dread.value = 1;
  const lamp = place.lamp(x, y, 0.9, EYE, 0, 0, { shine: 0.8 });
  let mood: Mood = 'hide';
  let left = 0;
  let out = DEEP;
  const go = (next: Mood, seconds = 0): void => {
    mood = next;
    left = seconds;
  };
  const move = (to: number, speed: number, dt: number): boolean => {
    out += Math.sign(to - out) * Math.min(Math.abs(to - out), speed * dt);
    return Math.abs(to - out) < 0.01;
  };
  const think = (w: World, dt: number, lose: () => void): void => {
    const p = w.you.root.position;
    const along = (p.x - x) * ux + (p.y - y) * uy;
    const across = Math.abs((p.x - x) * uy - (p.y - y) * ux);
    const near = Math.hypot(p.x - x, p.y - y) < NOTICE * noticed(w.own);
    const inLine = along > -0.5 && along < reach + 1.2 && across < BESIDE * noticed(w.own) + w.you.size * 0.5;
    if (fish.stun > 0 && mood !== 'hide') go('back');
    switch (mood) {
      case 'hide':
        move(DEEP, BACK_SPEED, dt);
        if (left <= 0 && near && fish.stun <= 0) go('watch');
        break;
      case 'watch':
        move(PEEK, 4, dt);
        if (!near) go('hide');
        else if (inLine && w.steering && w.safe <= 0 && w.air <= 0) {
          go('warn', WARNING);
          sound.play('growl', { gain: 0.45, pitch: 1.5 });
        }
        break;
      case 'warn':
        move(DRAWN, 2, dt);
        fish.want = 0.35;
        fish.flash = 1;
        if (left <= 0) {
          go('strike');
          sound.play('dash', { pitch: 0.7 });
        }
        break;
      case 'strike':
        fish.want = 1;
        if (snaps(w, fish, ux, uy, 0.5)) {
          bitten(w, fish, lose);
          go('hold', HOLD);
        } else if (move(reach, STRIKE_SPEED, dt)) {
          fish.shut = 0.8;
          fish.chomp = 1;
          go('hold', HOLD);
        }
        break;
      case 'hold':
        if (left <= 0) go('back');
        break;
      case 'back':
        if (move(DEEP, fish.stun > 0 ? BACK_SPEED * 0.6 : BACK_SPEED, dt)) go('hide', REST);
    }
  };
  return {
    fish,
    step(w, dt, lose) {
      left -= dt;
      // Its hole may still be dry: water that rises wakes it.
      const far = y > w.level.surface - 1 || Math.abs(w.you.root.position.x - x) > 30 || Math.abs(w.you.root.position.y - y) > 24;
      fish.root.visible = !far;
      if (far) {
        // It forgets you, so it never strikes without a warning when you come back.
        mood = 'hide';
        out = DEEP;
        left = fish.stun = 0;
        setLamp(lamp, 0, 0);
        return;
      }
      think(w, dt, lose);
      fish.v.set(mood === 'strike' ? 9 : 1.5, 0);
      pose(fish, dt);
      point(fish, ux, uy);
      slide(fish, x, y, ux, uy, out);
      const eyes = mood === 'warn' ? 1 : mood === 'strike' ? 0.7 : mood === 'watch' ? 0.4 : 0;
      const lit = eyes * (fish.stun > 0 ? 0.2 : 1);
      const ahead = out - EYE_BACK * SIZE;
      lamp.p.set(x + ux * ahead, y + uy * ahead, 1);
      setLamp(lamp, lamp.power + (lit * 4.5 - lamp.power) * Math.min(1, dt * 12), lamp.halo + (lit * 2.8 - lamp.halo) * Math.min(1, dt * 12));
    },
  };
}
