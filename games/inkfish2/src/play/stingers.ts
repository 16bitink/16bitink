/** Stinging jellyfish hang in your way. They cost no life, but nobody they touch can move for a moment, hunters included. */
import { sound } from '../audio/sound';
import { makeJellies, type Jelly } from '../engine/glow';
import type { Point } from '../levels/types';
import { bodyRadius } from '../logic/growth';
import { glowAfter, SPENT, STUN_HUNTER, STUN_YOU, stings } from '../logic/sting';
import { edible } from './food';
import { setLamp, type Predator, type World } from './world';

const SIZE = 0.95;
/** The colour of danger, so nobody takes one for the calm jellyfish behind. */
const HOT = '#ff4200';
const BRIGHT = 2.1;
const POWER = 2.4;
const HALO = 3;
/** Farther from you than this, hunters pass unharmed: a sting nobody sees would only waste the jellyfish. */
const SEEN = 13;
const NOTICE = 6;
const PUSH = 4;

interface Stinger extends Jelly { spent: number }

export function makeStingers(w: World, at: readonly Point[]): (dt: number, t: number) => void {
  const { place, you } = w;
  const all = at.map(([x, y]): Stinger => ({ x, y, z: 0, s: SIZE, lit: BRIGHT, spent: 0, lamp: place.lamp(x, y, 0, HOT, POWER, HALO, { shine: 0.6, behind: 1 }) }));
  const move = makeJellies(place.group, all);
  // In their places before the first stroke, while the level card is still up.
  move(0);
  const p = you.root.position;
  let told = false;

  function spend(j: Stinger): void {
    j.spent = SPENT;
    place.burst(j.lamp.p.x, j.lamp.p.y - 0.6, '#ffd08a', 50, 6, 1.1);
    sound.play('thunder', { pitch: 2.2, gain: 0.35 });
  }
  function stingYou(j: Stinger): void {
    spend(j);
    you.stun = STUN_YOU;
    you.flash = 1;
    const [dx, dy] = [p.x - j.lamp.p.x, p.y - j.lamp.p.y];
    const d = Math.hypot(dx, dy) || 1;
    you.v.set((dx / d) * PUSH, (dy / d) * PUSH);
    w.kick = Math.max(w.kick, 0.12);
    w.say('Stung! You cannot swim for a moment.');
  }
  function stingHunter(j: Stinger, f: Predator): void {
    spend(j);
    f.stun = Math.max(f.stun, STUN_HUNTER);
    w.say(edible(w, f) ? 'The hunter is stung. Eat it now!' : 'The hunter is stung. Swim away!');
  }
  const touches = (j: Stinger, x: number, y: number, r: number): boolean => stings(x - j.lamp.p.x, y - j.lamp.p.y, j.s, r);

  function step(j: Stinger, dt: number): void {
    j.spent = Math.max(0, j.spent - dt);
    const lit = glowAfter(j.spent);
    j.lit = BRIGHT * lit;
    setLamp(j.lamp, POWER * lit, HALO * lit);
    const gap = Math.hypot(p.x - j.lamp.p.x, p.y - j.lamp.p.y);
    if (j.spent > 0 || gap > SEEN) return;
    // Sparks run off its ribbons: it is charged.
    if (Math.random() < dt * 14) place.spark(j.lamp.p.x + (Math.random() - 0.5) * 1.5, j.lamp.p.y - 0.4 - Math.random() * 1.6, 0.3, (Math.random() - 0.5) * 1.6, -0.4, '#ffd23a', 0.12 + Math.random() * 0.1, 0.5);
    if (!told && gap < NOTICE && w.steering) {
      told = true;
      w.say('Stinging jellyfish! Keep off, or lead a hunter into one.', 4.5);
    }
    const hunter = w.predators.find((f) => f.away <= 0 && f.caught === null && f.stun <= 0 && touches(j, f.root.position.x, f.root.position.y, bodyRadius(f.size)));
    if (hunter) stingHunter(j, hunter);
    else if (w.steering && w.safe <= 0 && w.air <= 0 && touches(j, p.x, p.y, bodyRadius(you.size) * 0.8)) stingYou(j);
  }

  return (dt, t) => {
    move(t);
    all.forEach((j) => step(j, dt));
  };
}
