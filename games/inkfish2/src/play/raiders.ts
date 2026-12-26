/** Hunters of the air, another kind in every chapter. The rules of a strike are in src/logic/raider.ts. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import type { Lamp } from '../engine/glow';
import type { Point } from '../levels/types';
import { settle, solidOf, STILL, type Sway } from '../logic/bump';
import { canEat } from '../logic/growth';
import { CRUISE, inReach, LOCKED, raiderAt, raiderSize, rested, stepRaider, WARN, type Raider } from '../logic/raider';
import { bump } from './bump';
import { FLIER_BODIES } from './flierBodies';
import { gain, placePrey, relish } from './food';
import { ceilingAt } from './ice';
import { makeWings, type Wings } from './wings';
import { hurt, setLamp, type Prey, type World } from './world';

const HOT = '#ff5a1c';
const RANGE = 14;
const WORTH = 5;
/** Seconds until another one comes. */
const AWAY = 25;
const SHOCKED = 9;
/** You are told about it when it comes this near. */
const NOTICE = 10;
/** Its mouth lies this far before its middle, and its bite reaches this far, for size 1. */
const MOUTH = 0.75;
const BITE = 0.7;
/** The share of your size that it can hit. */
const BODY = 0.6;

interface Hawk extends Wings { state: Raider; away: number; readonly lamp: Lamp; readonly mark: Lamp; readonly home: number; wasIn: boolean; angle: number; sway: Sway }

export function makeRaiders(w: World, homes: readonly number[]): (dt: number, lose: () => void) => void {
  const { level, place, you } = w;
  const { left, right } = level.world;
  const look = place.biome.raider;
  const size = raiderSize(level.full);
  const wide = size * look.wide;
  const solid = solidOf(FLIER_BODIES[look.picture]);
  const p = you.root.position;
  let told = false;

  const hawks = homes.map((x, i): Hawk => ({
    ...makeWings(place.group, look.picture, look.bank), state: raiderAt(x, level.surface, i % 2 ? 1 : -1), home: x, away: 0, wasIn: false, angle: 0, sway: STILL,
    lamp: place.lamp(x, level.surface + CRUISE, 0.4, HOT, 1.6, 1.8, { shine: 0.35, behind: 1 }),
    // The light that shows where it will strike.
    mark: place.lamp(x, level.surface, 0.2, HOT, 0, 0, { shine: 2 }),
  }));

  /** Under ice nothing from above gets you, only on it. No strike goes through ice either. */
  const sheltered = (x: number, y: number): boolean => y < level.surface && ceilingAt(w, x, 0.1, 0) < level.surface;
  const open = (x: number, y: number): boolean => x > left + 2 && x < right - 2 && place.field.solid(x, y) > size * 0.6 && !sheltered(x, y);
  const exposed = (h: Hawk, x: number, y: number): boolean => inReach(look.kind, x - h.state.x, y - level.surface) && !sheltered(x, y);
  const meal = (): boolean => canEat(size, you.size, w.own);
  /** You first, then any small fish near the surface. */
  function preyOf(h: Hawk): Point | undefined {
    if (w.steering && w.safe <= 0 && !meal() && exposed(h, p.x, p.y)) return [p.x, p.y];
    const fish = w.shoal.find((f) => f.caught === null && exposed(h, f.root.position.x, f.root.position.y));
    return fish && [fish.root.position.x, fish.root.position.y];
  }

  function eaten(h: Hawk): void {
    relish(w, HOT, true);
    h.away = AWAY;
    h.root.visible = false;
    setLamp(h.lamp, 0, 0);
    setLamp(h.mark, 0, 0);
    w.eaten++;
    w.say(`You ate a ${look.name}!`);
    gain(w, WORTH);
  }

  function bite(h: Hawk, lose: () => void): void {
    place.burst(p.x, p.y, HOT, 40, 6);
    const side = Math.sign(p.x - h.state.x) || 1;
    if (w.own.shock) {
      h.state = rested(h.state, SHOCKED);
      place.burst(p.x, p.y, '#ffe14b', 90, 11, 1.4);
      w.say('Shocked it!');
    }
    hurt(w, side, lose);
  }

  function snatch(f: Prey, seen: boolean): void {
    place.burst(f.root.position.x, f.root.position.y, f.color, 24, 4.5);
    if (seen) sound.play('chomp', { gain: 0.35, pitch: 1.3 });
    placePrey(w, f, 13, 20);
  }

  /** What its mouth meets on the way. */
  function strike(h: Hawk, lose: () => void): void {
    const mx = h.state.x + Math.cos(h.angle) * h.state.dir * size * MOUTH;
    const my = h.state.y + Math.sin(h.angle) * size * MOUTH;
    const near = (x: number, y: number): number => Math.min(Math.hypot(x - mx, y - my), Math.hypot(x - h.state.x, y - h.state.y));
    if (w.steering && w.safe <= 0 && !meal() && !sheltered(p.x, p.y) && near(p.x, p.y) < size * BITE + you.size * BODY) return bite(h, lose);
    const seen = Math.abs(p.x - mx) < 16;
    for (const f of w.shoal) if (f.caught === null && !sheltered(f.root.position.x, f.root.position.y) && near(f.root.position.x, f.root.position.y) < size * BITE + f.size * 0.5) snatch(f, seen);
  }

  function warn(h: Hawk, before: Raider): void {
    const { mood, left: rest, spot } = h.state;
    if (mood === 'warn' && before.mood !== 'warn' && Math.abs(p.x - h.state.x) < 18) sound.play('growl', { gain: 0.5, pitch: 1.6 });
    // One ring as it picks you out, one more when the spot stays where it is.
    if (spot && mood === 'warn' && (before.mood !== 'warn' || (before.left > LOCKED && rest <= LOCKED))) place.ring(spot[0], spot[1], HOT, 2.6);
    if (mood === 'cruise' || !spot) return setLamp(h.mark, 0, 0);
    const grown = mood === 'warn' ? 1 - rest / WARN : 1;
    h.mark.p.set(spot[0], Math.min(spot[1], level.surface + 3), 0.2);
    setLamp(h.mark, 4 * grown, 1 + 1.6 * grown);
    if (mood === 'warn' && Math.random() < 0.5) place.spark(spot[0] + (Math.random() - 0.5) * 2.4 * size, level.surface - 0.1, 0.4, 0, 1.5 + Math.random() * 2, HOT, 0.12, 0.5);
  }

  function draw(h: Hawk, before: Raider, dt: number): void {
    const { state: r, root } = h;
    const [vx, vy] = [r.x - before.x, r.y - before.y];
    const aim = r.mood === 'strike' && Math.hypot(vx, vy) > 1e-4 ? Math.atan2(vy, Math.abs(vx)) : 0;
    h.angle += (aim - h.angle) * Math.min(1, dt * 14);
    h.sway = settle(h.sway, dt);
    root.position.set(r.x, r.y + h.sway.y, 0);
    root.rotation.z = h.angle * r.dir;
    root.scale.set(wide * r.dir, wide, wide);
    const falling = r.mood === 'strike' && vy < 0;
    h.beat(dt * (r.mood === 'warn' ? 11 : falling ? 1.5 : 5));
    h.fury.value += ((r.mood === 'cruise' ? 0 : 1) - h.fury.value) * Math.min(1, dt * 6);
    h.lamp.p.set(r.x, r.y, 0.4);
    setLamp(h.lamp, 1.4 + h.fury.value * 1.4, size * (1.7 + h.fury.value * 0.6));
    const inside = r.y < level.surface + 0.3;
    if (inside !== h.wasIn && Math.abs(p.x - r.x) < 22) {
      place.splash(r.x, 0.9);
      sound.play(inside ? 'dive' : 'leap', { gain: 0.6, pitch: 0.8 });
    }
    // The jaw cuts the water open.
    if (look.kind === 'skim' && inside) place.spark(r.x + r.dir * size, level.surface, 0.4, -r.dir * 3, 3 + Math.random() * 4, '#dff6ff', 0.16, 0.6, -13);
    h.wasIn = inside;
  }

  /** While it circles, it is as solid as anything else you cannot eat. When it strikes, it bites. */
  function knock(h: Hawk, before: Raider, dt: number): void {
    if (w.air <= 0 || dt <= 0) return;
    const { x, y, dir } = h.state;
    h.sway = bump(w, { root: h.root, dir, tilt: h.angle, wide, solid, vx: (x - before.x) / dt, vy: (y - before.y) / dt, sway: h.sway }) ?? h.sway;
  }

  function step(h: Hawk, dt: number, lose: () => void): void {
    if (h.away > 0) {
      if ((h.away -= dt) > 0) return;
      h.state = raiderAt(h.home, level.surface);
      h.wasIn = false;
      h.angle = 0;
      h.sway = STILL;
      h.root.visible = true;
    }
    const before = h.state;
    h.state = stepRaider(before, dt, { prey: preyOf(h), surface: level.surface, from: h.home - RANGE, to: h.home + RANGE, open }, look.kind);
    draw(h, before, dt);
    warn(h, before);
    h.root.userData.flyer = 'raider';
    h.root.userData.solid = solid;
    h.root.userData.mood = h.state.mood;
    const gap = Math.min(Math.hypot(h.state.x - w.lips.x, h.state.y - w.lips.y), Math.hypot(h.state.x - p.x, h.state.y - p.y));
    if (!told && !meal() && w.steering && gap < NOTICE) {
      told = true;
      w.say(look.hint, 5);
    }
    if (meal()) {
      you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1.2, 4));
      if (w.steering && gap < 0.65 + you.size * 0.8) return eaten(h);
    }
    if (h.state.mood === 'strike') strike(h, lose);
    else if (!meal()) knock(h, before, dt);
  }

  return (dt, lose) => hawks.forEach((h) => step(h, dt, lose));
}
