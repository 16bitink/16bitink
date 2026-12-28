/** Root eels in a level for friends. They strike at whoever crosses their line, but want nobody else while somebody who smells sweet is close, even behind rock. Runs on the host's device. No graphics here. */
import type { Hole } from '../levels/field';
import { BESIDE, DEEP, EEL_MOODS, HOLD, headFor, nearer, NOTICE, REACH, REST, WARNING, type EelMood } from '../logic/eel';
import { partySize } from '../party/rules';
import type { Mate } from './team';

/** They smell a Sweet scent from this near. */
export const SNIFFS = 13;
/** Its mouth takes whoever is this near to the front of it. */
const JAWS = 0.5;
/** The front of its body that bites, from the nose back. */
const HEAD = 1.7;

export interface RootEels {
  /** What each of them does. The screens move them by it. */
  readonly moods: readonly EelMood[];
  /** The mouths nobody sweet keeps busy. Glowflies do not go near them. */
  readonly loose: readonly { readonly x: number; readonly y: number }[];
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, bite: (p: Mate) => void): void;
}
export const eelMoodAt = (i: number): EelMood => EEL_MOODS[i]!;
/** Where somebody is, seen along the line of this eel. */
export function inLineOf({ x, y, ux, uy }: Hole, p: { readonly x: number; readonly y: number }): { readonly along: number; readonly across: number } {
  return { along: (p.x - x) * ux + (p.y - y) * uy, across: Math.abs((p.x - x) * uy - (p.y - y) * ux) };
}

export function makeRootEels(holes: readonly Hole[], surface: number): RootEels {
  const eels = holes.map((hole) => ({ hole, reach: hole.eel.reach ?? REACH, busy: false, mood: 'hide' as EelMood, left: 0, out: DEEP }));
  function think(e: (typeof eels)[number], prey: readonly Mate[], near: boolean, bite: (p: Mate) => void): void {
    const go = (mood: EelMood, seconds = 0): void => void Object.assign(e, { mood, left: seconds });
    const crosses = (p: Mate): boolean => {
      const { along, across } = inLineOf(e.hole, p);
      return along > -0.5 && along < e.reach + 1.2 && across < BESIDE + partySize(p.points) * 0.5;
    };
    if (e.mood === 'hide' && e.left <= 0 && near) go('watch');
    else if (e.mood === 'watch') {
      if (!near) go('hide');
      else if (prey.some(crosses)) go('warn', WARNING);
    } else if (e.mood === 'warn' && e.left <= 0) go('strike');
    else if (e.mood === 'strike') {
      const hit = prey.find((p) => {
        const { along, across } = inLineOf(e.hole, p);
        const size = partySize(p.points) * 0.6;
        return across < JAWS + size && along < e.out + JAWS + size && along > e.out - HEAD - size;
      });
      if (hit) bite(hit);
      if (hit || e.out >= e.reach - 0.01) go('hold', HOLD);
    } else if (e.mood === 'hold' && e.left <= 0) go('back');
    else if (e.mood === 'back' && e.out <= DEEP + 0.01) go('hide', REST);
  }
  return {
    get moods() {
      return eels.map((e) => e.mood);
    },
    get loose() {
      return eels.filter((e) => !e.busy).map(({ hole }) => ({ x: hole.x, y: hole.y }));
    },
    step(dt, all, free, bite) {
      const here = all.filter((p) => free(p) && p.rest <= 0 && p.y < surface);
      for (const e of eels) {
        const by = here.filter((p) => Math.hypot(p.x - e.hole.x, p.y - e.hole.y) < SNIFFS);
        const sweet = by.filter((p) => p.skill === 'lure');
        e.busy = sweet.length > 0;
        const { to, speed } = headFor(e.mood, e.reach);
        e.left -= dt;
        // In small steps, or it would strike through somebody.
        const steps = e.mood === 'strike' ? Math.max(1, Math.ceil((speed * dt) / 0.4)) : 1;
        for (let n = 0; n < steps; n++) {
          e.out = nearer(e.out, to, (speed * dt) / steps);
          const was = e.mood;
          think(e, sweet.length ? sweet : by, by.some((p) => sweet.length > 0 || Math.hypot(p.x - e.hole.x, p.y - e.hole.y) < NOTICE), bite);
          if (e.mood !== was) break;
        }
      }
    },
  };
}
