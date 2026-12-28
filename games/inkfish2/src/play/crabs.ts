/** Lantern crabs on the seabed. A small one is a meal that hides in its shell; a big one pinches. */
import { sound } from '../audio/sound';
import { floorBelow } from '../levels/field';
import type { CrabHome } from '../levels/types';
import { crabAt, pinchReach, shut, stepCrab, trackOf, type Crab, type Track } from '../logic/crab';
import { AMBER, crabShapes, makeCrabBody, MIDDLE, type CrabBody } from './crabBody';
import { edible, gain, HUNTER, pullIn, relish, seek, worth } from './food';
import { crystalAt, hurt, inSight, type World } from './world';

const WORTH = 3;
/** Seconds until another one comes, once you are out of sight. */
const AWAY = 25;
const UNSEEN = 14;
const SHOCKED = 4;
const NOTICE = 6;

interface Walker extends CrabBody {
  readonly home: CrabHome;
  readonly track: Track;
  state: Crab;
  floor: number;
  away: number;
}

/** Draws them and moves them. Called once a frame. */
export function makeCrabs(w: World, homes: readonly CrabHome[]): (dt: number, lose: () => void) => void {
  const { place, you } = w;
  const { field } = place;
  const looks = crabShapes();
  const floorAt = (x: number, y: number): number => floorBelow(field, x, y);
  let told = { small: false, big: false };

  const crabs = homes.map((home, i): Walker => {
    const floor = floorAt(home.x, home.y);
    return Object.assign(makeCrabBody(place, looks, home.size, home.x, floor, i, floorAt), {
      home, floor, away: 0, state: crabAt(home.x, i % 2 ? 1 : -1, i * 2),
      track: trackOf(floorAt, field.solid, [home.x, home.y], home.size, (x, y) => crystalAt(w, x, y, 0.5)),
    });
  });

  function eaten(c: Walker): void {
    relish(w, AMBER, true);
    sound.play('shatter', { pitch: 1.8, gain: 0.35 });
    c.caught = null;
    c.away = AWAY;
    c.show(false);
    w.eaten++;
    w.say('Crunch! A lantern crab!');
    gain(w, w.sizesAt ? worth(c.home.size, HUNTER) * (w.feast ?? 1) : WORTH);
    w.met?.('crab');
  }

  /** True while it is gone. */
  function waiting(c: Walker, dt: number): boolean {
    if (c.away <= 0) return false;
    c.away = Math.max(0.01, c.away - dt);
    const p = you.root.position;
    if (c.away > 0.01 || (w.sight ? inSight(w, c.home.x, c.floor, c.size) : Math.hypot(p.x - c.home.x, p.y - c.floor) < UNSEEN)) return true;
    c.away = 0;
    c.state = crabAt(c.home.x);
    c.floor = floorAt(c.home.x, c.home.y);
    c.show(true);
    return false;
  }

  function hint(prey: boolean, gap: number): void {
    const kind = prey ? 'small' : 'big';
    if (told[kind] || gap > NOTICE || !w.steering) return;
    told = { ...told, [kind]: true };
    w.say(prey ? 'A lantern crab! It hides in its shell. Wait, or dash to crack it.' : 'Raised claws pinch! Eat this crab once you are bigger.', 4.5);
  }

  function pinch(c: Walker, lose: () => void): void {
    const q = c.root.position;
    place.burst(q.x, q.y + c.size * 0.8, '#ff5a1c', 30, 5);
    if (w.own.shock) {
      c.state = { ...c.state, mood: 'hide', left: SHOCKED };
      place.burst(you.root.position.x, you.root.position.y, '#ffe14b', 90, 11, 1.4);
      w.say('Shocked it!');
    } else c.state = { ...c.state, mood: 'rest', left: 1.7 };
    hurt(w, Math.sign(you.root.position.x - q.x) || 1, lose);
  }

  function step(c: Walker, dt: number, lose: () => void): void {
    if (waiting(c, dt)) return;
    if (c.caught !== null) {
      if (pullIn(you, c, dt)) eaten(c);
      else c.root.scale.setScalar(c.shown);
      return;
    }
    const p = you.root.position;
    const q = c.root.position;
    const gap = Math.hypot(p.x - q.x, p.y - q.y);
    const prey = edible(w, c);
    const open = w.steering && w.safe <= 0 && w.air <= 0;
    const { mood: before, x: from } = c.state;
    c.state = stepCrab(c.state, dt, { youX: p.x, gap, prey, open, size: c.size, you: you.size }, c.track);
    if (c.state.mood === 'threat' && before !== 'threat') sound.play('growl', { gain: 0.3, pitch: 1.9 });
    if (c.state.mood === 'hide' && before === 'walk') sound.play('knock', { gain: 0.4, pitch: 1.8 });
    c.floor = floorAt(c.state.x, c.floor + 0.8);
    // It jumps at you as it pinches.
    const jump = c.state.mood === 'pinch' ? Math.sin(Math.min(1, c.state.left / 0.3) * Math.PI) * 0.55 * c.size : 0;
    q.set(c.state.x, c.floor + MIDDLE * c.shown + jump, 0);
    hint(prey, gap);
    if (c.state.mood === 'pinch' && open && !prey && gap < pinchReach(c.size, you.size)) pinch(c, lose);
    if (!shut(c.state, you.v.length())) seek(w, c);
    c.look(dt, { state: c.state, floor: c.floor, moved: c.state.x - from, meal: prey, youX: p.x });
  }

  return (dt, lose) => crabs.forEach((c) => step(c, dt, lose));
}
