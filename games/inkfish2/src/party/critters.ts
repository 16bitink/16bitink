/** The lantern crabs and flying animals of a shared sea on this screen. The host moves them; a bite counts once the host agrees. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import type { Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Place } from '../engine/place';
import { floorBelow } from '../levels/field';
import { settle, solidOf, STILL, type Sway } from '../logic/bump';
import { shut, type CrabMood } from '../logic/crab';
import { bump } from '../play/bump';
import { AMBER, crabShapes, makeCrabBody, MIDDLE, type CrabBody } from '../play/crabBody';
import { FLIER_BODIES } from '../play/flierBodies';
import { crunch, pullIn, relish, seek } from '../play/food';
import { makeWings, type Wings } from '../play/wings';
import { setLamp, type World } from '../play/world';
import type { PartyMap } from './maps';
import type { CrabAt, FlyerAt } from './messages';
import { makeTrack, type Track } from './motion';
import { isMeal } from './rules';
import { flyerSizes } from './wildlife';

/** With no word from the host about your bite, it is back after this many seconds. */
const DOUBT = 1.2;
/** Said once in a round, when a crab is this near. */
const NOTICE = 6;
/** How often one that is too big tells you so. */
const QUIET = 6;

/** What both kinds share: which life of it is on screen, and whether it is there. */
interface Life { readonly track: Track; /** Which life of it is on screen. */ turn: number; away: boolean; /** You bit it, and wait for the host. */ hidden: number }
interface Walker extends Life { readonly body: CrabBody; mood: CrabMood; clock: number; x: number; floor: number; by: Fish | undefined }
interface Flier extends Life, Wings { readonly size: number; readonly lamp: Lamp; dir: number; sway: Sway }

export interface Critters {
  readonly crabs: readonly Walker[];
  readonly flyers: readonly Flier[];
  hearCrabs(all: readonly CrabAt[], t: number): void;
  hearFlyers(all: readonly FlyerAt[], t: number): void;
  /** Somebody else ate one. */
  taken(what: 'crab' | 'flyer', i: number, turn: number, by: Fish): void;
  /** Where crab number `i` pinched. */
  pinched(i: number): THREE.Vector3 | undefined;
  /** `mayEat` is false while you only watch, or sit in a mouth yourself. */
  step(dt: number, show: number, mayEat: boolean, bit: (what: 'crab' | 'flyer', i: number, turn: number) => void): void;
}

export function makeCritters(w: World, map: PartyMap): Critters {
  const { place, you } = w;
  const life = (): Life => ({ track: makeTrack(), turn: 0, away: false, hidden: 0 });
  const floorAt = (x: number, y: number): number => floorBelow(place.field, x, y);
  const shapes = crabShapes();
  const crabs = (map.crabs ?? []).map(({ x, y, size }, i): Walker => {
    const floor = floorAt(x, y);
    return { ...life(), body: makeCrabBody(place, shapes, size, x, floor, i, floorAt), mood: 'walk', clock: i * 2, x, floor, by: undefined };
  });
  const flyers = makeFliers(place, map).map((f): Flier => ({ ...f, ...life(), dir: 1, sway: STILL }));
  const look = place.biome.flyer;
  const solid = solidOf(FLIER_BODIES[look.picture]);
  let told = { small: false, big: false };
  let quiet = 0;

  function heard(f: Life, m: CrabAt | FlyerAt, t: number, vx: number, vy: number): void {
    if (m.turn > f.turn) {
      f.turn = m.turn;
      f.hidden = 0;
      f.track.clear();
    }
    f.away = m.away;
    f.track.push(t, { x: m.x, y: m.y, vx, vy });
  }
  function hint(c: Walker, meal: boolean, gap: number): void {
    const kind = meal ? 'small' : 'big';
    if (told[kind] || gap > NOTICE) return;
    told = { ...told, [kind]: true };
    w.say(meal ? 'A lantern crab! Wait until it comes out, or dash to crack its shell.' : 'Raised claws pinch! Eat this crab once you are bigger.', 4);
  }
  function stepCrab(c: Walker, i: number, dt: number, show: number, mayEat: boolean, bit: (turn: number) => void): void {
    const { body } = c;
    const at = c.track.at(show);
    c.hidden = Math.max(0, c.hidden - dt);
    if (body.caught !== null) {
      if (!pullIn(c.by ?? you, body, dt)) return void body.root.scale.setScalar(body.shown);
      if (c.by) crunch({ place }, c.by, AMBER, true);
      else {
        relish(w, AMBER, true);
        sound.play('shatter', { pitch: 1.8, gain: 0.35 });
        w.say('Crunch! A lantern crab!');
      }
      body.caught = null;
      c.by = undefined;
      c.hidden = DOUBT;
      return body.show(false);
    }
    body.show(at !== undefined && !c.away && c.hidden <= 0);
    if (!at || !body.root.visible) return;
    const p = you.root.position;
    const moved = at.x - c.x;
    c.x = at.x;
    c.floor = floorAt(at.x, at.y + 0.6);
    c.clock += dt;
    body.root.position.set(at.x, c.floor + MIDDLE * body.shown, 0);
    const meal = isMeal(body.size, you.size);
    if (mayEat && you.stun <= 0 && w.air <= 0) {
      hint(c, meal, p.distanceTo(body.root.position));
      if (!shut({ mood: c.mood, left: 0, x: c.x, dir: 1, clock: c.clock }, you.v.length())) seek(w, body);
      if ((body.caught as number | null) !== null) bit(c.turn);
    }
    body.look(dt, { state: c, floor: c.floor, moved, meal, youX: p.x });
  }
  function stepFlyer(f: Flier, dt: number, show: number, mayEat: boolean, bit: (turn: number) => void): void {
    const at = f.track.at(show);
    f.hidden = Math.max(0, f.hidden - dt);
    const there = at !== undefined && !f.away && f.hidden <= 0;
    f.root.visible = there;
    setLamp(f.lamp, there ? 0.8 + f.size : 0, there ? 0.7 + f.size : 0);
    if (!there) return;
    f.sway = settle(f.sway, dt);
    if (Math.abs(at.vx) > 0.2) f.dir = Math.sign(at.vx);
    f.beat((dt * 6.5) / (0.6 + f.size * 0.6));
    const wide = f.size * look.wide;
    const q = f.root.position.set(at.x, at.y + f.sway.y, 0);
    f.root.scale.set(wide * f.dir, wide, wide);
    f.lamp.p.set(q.x, q.y, 0.3);
    const meal = isMeal(f.size, you.size);
    f.dread.value += ((meal ? 0 : 1) - f.dread.value) * Math.min(1, dt * 6);
    if (!mayEat || w.air <= 0) return;
    const p = you.root.position;
    if (!meal) {
      const sway = bump(w, { root: f.root, dir: f.dir, tilt: 0, wide, solid, vx: at.vx, vy: 0, sway: f.sway });
      if (!sway) return;
      f.sway = sway;
      if (quiet > 0) return;
      quiet = QUIET;
      return w.say(`This ${look.name} is too big for you. Catch a smaller one.`);
    }
    // Frozen or shocked you bite nothing: the host would not count it.
    if (you.stun > 0) return;
    const gap = Math.min(q.distanceTo(w.lips), q.distanceTo(p));
    you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1, 3.5));
    if (gap > 0.65 + you.size * 0.8) return;
    f.hidden = DOUBT;
    place.burst(q.x, q.y, look.color, 60, 6, 1.2);
    relish(w, look.color, true);
    w.say(`You caught a ${look.name}!`);
    bit(f.turn);
  }
  return {
    crabs,
    flyers,
    hearCrabs: (all, t) => all.forEach((m, i) => {
      const c = crabs[i];
      if (!c) return;
      const before = c.mood;
      heard(c, m, t, 0, 0);
      c.mood = m.mood;
      if (m.away || before === m.mood || Math.hypot(m.x - you.root.position.x, m.y - you.root.position.y) > NOTICE * 1.5) return;
      if (m.mood === 'threat') sound.play('growl', { gain: 0.3, pitch: 1.9 });
      if (m.mood === 'hide') sound.play('knock', { gain: 0.4, pitch: 1.8 });
    }),
    hearFlyers: (all, t) => all.forEach((m, i) => flyers[i] && heard(flyers[i], m, t, m.vx, m.vy)),
    taken(what, i, turn, by) {
      const f = what === 'crab' ? crabs[i] : flyers[i];
      // It may be back already, when this comes late.
      if (!f || f.turn > turn + 1 || f.hidden > 0) return;
      if ('body' in f) {
        if (f.body.caught !== null || !f.body.root.visible) return;
        f.body.caught = 0;
        f.body.from.copy(f.body.root.position);
        f.by = by;
        return;
      }
      f.hidden = DOUBT;
      place.burst(f.root.position.x, f.root.position.y, look.color, 60, 6, 1.2);
    },
    pinched: (i) => crabs[i]?.body.root.position,
    step(dt, show, mayEat, bit) {
      quiet -= dt;
      crabs.forEach((c, i) => stepCrab(c, i, dt, show, mayEat, (turn) => bit('crab', i, turn)));
      flyers.forEach((f, i) => stepFlyer(f, dt, show, mayEat, (turn) => bit('flyer', i, turn)));
    },
  };
}
function makeFliers(place: Place, map: PartyMap): (Wings & { readonly size: number; readonly lamp: Lamp })[] {
  const { flyer } = place.biome;
  return flyerSizes(map).map((size) => {
    const wings = makeWings(place.group, flyer.picture, flyer.bank);
    wings.root.visible = false;
    return { ...wings, size, lamp: place.lamp(0, 0, 0.3, flyer.color, 0, 0, { shine: 0.5, behind: 1 }) };
  });
}
