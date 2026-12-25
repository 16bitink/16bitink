import { sound } from '../audio/sound';
import { chunksOf, iceDepth, iceHop, lidOver, restOn, slide, smashDown, SMASH_UP, SOLID, touches, type IceChunk } from '../logic/ice';
import { bodyRadius, breaks, dashWait } from '../logic/growth';
import { howToBreak, type World } from './world';

/** A piece of ice that is still whole. `i` is its number in the picture. */
export interface IcePiece extends IceChunk { readonly i: number }

/** Speed that carries you on through the hole you made. */
const THROUGH = 11;
/** Pushing against ice this long brings a word of advice, and then none for a while. */
const ASK_AFTER = 0.3;
const QUIET = 2.5;
/** Sliding for this long means there is no water to slide to. */
export const LOST_ON_ICE = 12;
/** Falling past the edge of the ice, this deep below its top, is falling into the water. */
const MISSED = 0.5;
const HOP_ALONG = 3;
/** Room beside you on the ice that a giant leaves whole. */
const SPARED = 3;
/** Breaking ice is heard from this far. */
const HEARD = 26;
/** Lying on ice that is waiting to melt, there is nowhere to go: you are put back sooner. */
const NO_WAY_ON = 5;
/** How fast shards fly when you break out, and when you crash in. */
const SHARDS_UP = 15;
const SHARDS_DOWN = 7;

const can = (w: World, c: IceChunk): boolean => c.need < SOLID && breaks(c, w.step, w.own);
/** The highest a round body can be in the water here. */
export const ceilingAt = (w: World, x: number, r: number, air: number): number => {
  const lid = w.ice.length ? lidOver(w.ice, x, r) : 0;
  return w.level.surface - (lid ? lid + r : air);
};

function smash(w: World, pieces: readonly IcePiece[]): void {
  w.ice = w.ice.filter((c) => !pieces.includes(c));
  for (const c of pieces) {
    w.place.ice?.smash(c.i, w.you.v.y > 0 ? SHARDS_UP : SHARDS_DOWN);
    w.place.burst(c.x, w.level.surface, '#bfefff', 24, 7, 1.2);
  }
  w.place.splash(w.you.root.position.x, 1.1);
  w.you.flash = 1;
  sound.play('shatter', { pitch: 1.25 });
  w.hold = 0.06;
  w.kick = 0.24;
}

/** Ice that breaks without your help: every piece this near, but never the ones you lie on. */
export function breakIce(w: World, x: number, reach: number): void {
  const p = w.you.root.position;
  const hit = w.ice.filter((c) => Math.abs(c.x - x) < reach + c.half && !(w.air > 0 && Math.abs(c.x - p.x) < c.half + SPARED));
  shatter(w, hit);
}
/** Breaks these pieces and throws them high. */
export function shatter(w: World, pieces: readonly IcePiece[]): void {
  if (!pieces.length) return;
  w.ice = w.ice.filter((c) => !pieces.includes(c));
  for (const c of pieces) {
    w.place.ice?.smash(c.i, SHARDS_UP);
    w.place.burst(c.x, w.level.surface, '#bfefff', 14, 7, 1.2);
  }
  if (Math.abs(pieces[0]!.x - w.you.root.position.x) > HEARD) return;
  sound.play('shatter', { pitch: 1.05, gain: 0.8 });
  w.kick = Math.max(w.kick, 0.16);
}
/** The whole ice again, as it was. */
export function refreeze(w: World): void {
  w.ice = piecesOf(w.level);
  w.place.ice?.restore();
}
export const piecesOf = (level: World['level']): IcePiece[] => chunksOf(level.ice).map((c, i) => ({ ...c, i }));

function advise(w: World, hardest: number): void {
  if (w.pushing < ASK_AFTER) return;
  w.pushing = -QUIET;
  const thaws = w.ice.some((c) => c.thaw && Math.abs(c.x - w.you.root.position.x) < c.half + 1);
  if (thaws) w.say('Hard as rock! Wake the ice star to melt it.');
  else if (hardest >= SOLID) w.say('This ice is as hard as rock. Look for open water or thinner ice.');
  else if (breaks({ need: hardest }, w.step, w.own)) w.say('Press Dash to smash the ice.');
  else w.say(`This ice is too thick. ${howToBreak(w, hardest)}`);
}

/** Holds you under the ice, or lets you burst through it. False in open water. */
export function underIce(w: World, dt: number): boolean {
  const { you } = w;
  const p = you.root.position;
  const r = bodyRadius(you.size);
  const over = w.ice.filter((c) => touches(c, p.x, r));
  if (!over.length) return false;
  const lid = w.level.surface - Math.max(...over.map((c) => iceDepth(c.need))) - r;
  if (p.y < lid) {
    if (p.y < lid - 0.6) w.pushing = 0;
    return true;
  }
  const hard = you.v.y > SMASH_UP;
  const weak = over.filter((c) => can(w, c));
  if (hard && weak.length) {
    smash(w, weak);
    if (weak.length === over.length) {
      you.v.y = Math.max(you.v.y, THROUGH);
      return true;
    }
  } else if (hard) {
    sound.play('knock', { pitch: 1.4 });
    w.place.burst(p.x, lid + r, '#dff8ff', 16, 4);
    w.pushing = Math.max(w.pushing, ASK_AFTER);
  }
  p.y = Math.max(lid, p.y - 9 * dt);
  you.v.y = Math.min(0, you.v.y);
  w.pushing += w.wish.y > 2 || w.pushing < 0 || w.pushing >= ASK_AFTER ? dt : 0;
  advise(w, Math.max(...over.map((c) => c.need)));
  return true;
}

/** Coming down on ice: you slide along it, or crash through if you are big enough and land hard. True while you lie on it. */
export function onIce(w: World, fromY: number, dt: number): boolean {
  const { you } = w;
  const p = you.root.position;
  const r = bodyRadius(you.size);
  const rest = w.level.surface + restOn(r);
  const was = w.iced;
  w.iced = false;
  if (!w.ice.length || you.v.y > 0 || p.y > rest || fromY < rest - MISSED) return false;
  const below = w.ice.filter((c) => Math.abs(p.x - c.x) <= c.half + r * 0.2);
  if (!below.length) return false;
  if (you.v.y < -smashDown(w.sliding, w.own.slide) && below.every((c) => can(w, c))) {
    smash(w, below);
    you.v.y *= 0.7;
    return false;
  }
  if (w.sliding > NO_WAY_ON && below.some((c) => c.thaw)) {
    w.say('Hard as rock! Wake the ice star to melt it.');
    w.sliding = LOST_ON_ICE + 1;
  }
  if (!was) {
    // Your breath is back at once, so you can hop.
    if (w.sliding === 0) w.dash = 0;
    sound.play('dive', { gain: 0.4, pitch: 1.6 });
    w.place.burst(p.x, w.level.surface + 0.4, '#f2fbff', 22, 4);
  }
  w.iced = true;
  w.sliding += dt;
  p.y = rest;
  you.v.set(slide(you.v.x, w.wish.x, you.dir, w.own.slide, dt), 0);
  if (Math.random() < dt * 60) w.place.spark(p.x - Math.sign(you.v.x) * you.shown, w.level.surface + 0.4, 0.6, -you.v.x * 0.15, 1.5 + Math.random() * 2, '#eafaff', 0.1 + Math.random() * 0.12, 0.6, -6);
  return true;
}

/** A Dash while you lie on the ice. */
export function hopOffIce(w: World): void {
  if (w.dash > 0) return;
  const { you } = w;
  w.dash = dashWait(w.own) * 0.5;
  w.iced = false;
  you.v.set(you.v.x + (Math.sign(you.v.x) || you.dir) * HOP_ALONG, iceHop(w.own.slide));
  you.flash = Math.max(you.flash, 0.5);
  sound.play('leap', { pitch: 1.3 });
}
