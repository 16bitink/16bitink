import { sound } from '../audio/sound';
import type { Lamp } from '../engine/glow';
import { makeCrack, makePlate, type Plate } from '../engine/stone';
import type { Point } from '../levels/types';
import { SMASH_UP } from '../logic/ice';
import { gain } from './food';
import { setLamp, type Door, type World } from './world';

/** Cracked walls with rooms behind them, and stone doors that open when their plates glow. */
const WARM = '#ffb648';
const AQUA = '#46ffe8';
const GOLD = '#ffc85a';
/** Points for a room you find. */
const FOUND = 4;
/** You are told about a cracked wall from this near. */
const NEAR = 1.2;
/** Echo sense hears cracks from this far, and rings this often. */
const ECHO = 16;
const RING_EVERY = 2.6;
const TOUCH = 1.1;
/** A dash still counts this many seconds after it has lost its speed: you need not judge the distance. */
const HOT = 0.8;
/** Seconds a door takes to roll away. You may pass once it is this far. */
const ROLL = 1.7;
const PASS = 0.55;

export interface Secrets {
  step(dt: number): void;
  /** Cracks still closed, as Echo sense hears them. Empty without the card. */
  heard(): readonly Point[];
}

/** Which way the rock lies from a point on its skin. */
export function intoRock(w: Pick<World, 'place'>, x: number, y: number): Point {
  const { solid } = w.place.field;
  const [gx, gy] = [solid(x - 0.6, y) - solid(x + 0.6, y), solid(x, y - 0.6) - solid(x, y + 0.6)];
  const l = Math.hypot(gx, gy) || 1;
  return [gx / l, gy / l];
}

function makeCracks(w: World): Secrets {
  const { place, you } = w;
  const cracks = (w.level.secrets ?? []).map((s, i) => {
    const [ux, uy] = intoRock(w, s.x, s.y);
    const lamp = place.lamp(s.x - ux * 0.5, s.y - uy * 0.5, 1.2, WARM, 0.9, 1.1, { shine: 0.5, behind: 1.6 });
    const crack = makeCrack(place.group, s.x, s.y, s.r, ux, uy);
    // In the open sea it may have been found on another day.
    if (w.found.has(i)) {
      crack.mesh.visible = false;
      setLamp(lamp, 0, 0);
    }
    return { ...s, i, ux, uy, lamp, ...crack, ring: Math.random() * RING_EVERY, told: false };
  });
  let hot = 0;
  const shut = (): typeof cracks => cracks.filter((c) => !w.found.has(c.i));
  return {
    heard: () => (w.own.echo ? shut().map((c): Point => [c.x, c.y]) : []),
    step(dt) {
      const p = you.root.position;
      hot = you.v.length() > SMASH_UP ? HOT : hot - dt;
      for (const c of shut()) {
        const far = Math.hypot(p.x - c.x, p.y - c.y);
        const hears = w.own.echo > 0 && far < ECHO;
        const close = Math.max(0, 1 - far / 7);
        c.shine.value += (0.45 + close * 0.9 + (hears ? 0.9 : 0) - c.shine.value) * Math.min(1, dt * 3);
        c.lamp.power = 0.9 + c.shine.value;
        // A few grains and bubbles leak out: somebody who looks closely sees it from across a hall.
        if (far < 20 && Math.random() < dt * 2.2) place.spark(c.x - c.ux * 0.2, c.y - c.uy * 0.2, 0.9, -c.ux * 0.9, 0.7 + Math.random() * 0.5, Math.random() < 0.5 ? WARM : '#dff8ff', 0.09, 1.3, 0.5);
        if (hears && (c.ring -= dt) <= 0) {
          c.ring = RING_EVERY;
          place.ring(c.x, c.y, '#8df0ff', 3);
        }
        if (far > c.r + you.size * 0.9 || w.air > 0) continue;
        if (hot <= 0) {
          if (far < c.r + you.size * 0.9 && !c.told && w.steering) w.say('This wall sounds hollow. Dash into it!', 3.5);
          c.told = true;
          continue;
        }
        w.found.add(c.i);
        c.mesh.visible = false;
        setLamp(c.lamp, 0, 0);
        place.openSecret(c.i);
        for (const color of ['#cdbb94', '#7f97a0', WARM]) place.burst(c.x + c.ux * 0.6, c.y + c.uy * 0.6, color, 46, 8, 1.8);
        sound.play('shatter', { pitch: 0.7 });
        sound.play('lantern', { gain: 0.6 });
        w.hold = 0.08;
        w.kick = 0.3;
        w.say('A secret room!');
        gain(w, FOUND);
      }
    },
  };
}

interface Button extends Plate { readonly x: number; readonly y: number; readonly door: Door; readonly lamp: Lamp; on: boolean }
function makePlates(w: World): (dt: number) => void {
  const { place, you } = w;
  const doors = w.doors.filter((d) => d.look === 'gate');
  const buttons = doors.flatMap((door, i) => w.level.gates![i]!.plates.map(([x, y]): Button => ({
    ...makePlate(place.group, x, y), x, y, door, on: false, lamp: place.lamp(x, y, 0.3, AQUA, 1.8, 2, { shine: 0.5, behind: 1.6 }),
  })));
  w.plates.push(...buttons);
  const rolling = new Map<Door, number>();
  return (dt) => {
    const p = you.root.position;
    for (const b of buttons) {
      b.lit.value += ((b.on ? 1 : 0) - b.lit.value) * Math.min(1, dt * 5);
      if (b.on || w.air > 0 || Math.hypot(p.x - b.x, p.y - b.y) > TOUCH + you.size) continue;
      b.on = true;
      b.lamp.color.set(GOLD);
      setLamp(b.lamp, 3, 2.8);
      place.burst(b.x, b.y, GOLD, 60, 6, 1.2);
      place.ring(b.x, b.y, GOLD, 3.4);
      const left = buttons.filter((o) => o.door === b.door && !o.on).length;
      sound.play(left ? 'lantern' : 'door');
      w.say(left ? (left === 1 ? 'One more plate for this door.' : `${left} more plates for this door.`) : 'A stone door rolls open!');
      if (!left) rolling.set(b.door, 0);
      w.changed();
    }
    for (const [door, at] of rolling) {
      const k = Math.min(1, at + dt / ROLL);
      rolling.set(door, k);
      door.roll?.(k);
      w.kick = Math.max(w.kick, Math.hypot(p.x - door.x, p.y - door.y) < 14 ? 0.05 : 0);
      if (k > PASS && !door.broken) {
        door.broken = true;
        setLamp(door.lamp, 0, 0);
        w.changed();
      }
      if (k >= 1) rolling.delete(door);
    }
  };
}

export function makeSecrets(w: World): Secrets {
  const cracks = makeCracks(w);
  const plates = makePlates(w);
  return {
    heard: cracks.heard,
    step(dt) {
      cracks.step(dt);
      plates(dt);
    },
  };
}
