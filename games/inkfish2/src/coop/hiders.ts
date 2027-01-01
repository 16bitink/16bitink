/**
 * Fish that hide in tube sponges, hunted as a grouper and a moray eel do. Each has two sponges. Come to the one it hides in, and it bolts to the other.
 * With a friend at both it has nowhere to go, and can be caught. Runs on the host's device. No graphics here.
 */
import { clearLine, type Spot } from './light';
import { pushOut } from '../levels/push';
import type { Field } from '../levels/field';
import { lipsOf } from '../logic/bodies';
import { lean } from '../party/crowd';
import { partySize } from '../party/rules';
import type { FlowerMood, Quarry, QuarryDef, QuarryMood } from './quarry';
import type { Mate } from './team';

const SEES = 9;
const BOLTS = 12;
const STROLL = 1.8;
/** So near to a sponge a friend scares out what is in it, after a moment. */
const STIR = { near: 2.6, after: 0.45 } as const;
/** So near to a sponge a friend is in the way. */
export const IN_THE_WAY = 4.2;
/** It bolts at least so far before it sees that the other one is taken too. */
const COMMITS = 3;
const LOST = { lasts: 2.8, speed: 2.4 } as const;
/** With nobody to help, it is out of breath after so many bolts. */
const BREATHLESS = 3;
/** Left alone for so long, it comes out again. */
const SHY = 4;
const SIZE = 0.5;
const INSIDE = 0.5;

interface Loose { x: number; y: number; vx: number; vy: number; mood: QuarryMood; readonly share: number; readonly home: Spot; readonly holes: readonly [number, number]; /** The sponge it is in or on its way to. */ to: 0 | 1; left: number; stir: number; bolts: number; readonly from: { x: number; y: number }; readonly bob: number }

export function makeHiders({ at, holes = [] }: QuarryDef, field: Pick<Field, 'solid'>): Quarry {
  const spots = holes.map(([x, y]) => ({ x, y }));
  const all = at.map(([x, y], i): Loose => ({ x, y, vx: 0, vy: 0, mood: 'calm', share: 1, home: { x, y }, holes: [i * 2, i * 2 + 1], to: 0, left: 0, stir: 0, bolts: 0, from: { x, y }, bob: i * 2.1 }));
  const gap = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
  const holeOf = (f: Loose, k: 0 | 1): Spot => spots[f.holes[k]]!;
  const taken = (f: Loose, k: 0 | 1, mates: readonly Mate[]): boolean => mates.some((p) => gap(p, holeOf(f, k)) < IN_THE_WAY);
  const go = (f: Loose, to: 0 | 1): void => {
    Object.assign(f, { mood: 'flees', to, stir: 0, left: 0 });
    Object.assign(f.from, { x: f.x, y: f.y });
  };
  const lose = (f: Loose): void => void Object.assign(f, { mood: 'torn', left: LOST.lasts, bolts: 0 });
  const nearer = (f: Loose): 0 | 1 => (gap(f, holeOf(f, 0)) <= gap(f, holeOf(f, 1)) ? 0 : 1);
  const other = (k: 0 | 1): 0 | 1 => (k ? 0 : 1);

  function calm(f: Loose, time: number, near: readonly Mate[], mates: readonly Mate[]): Spot {
    if (near.length) {
      const first = nearer(f);
      go(f, taken(f, first, mates) ? other(first) : first);
    }
    return { x: f.home.x + Math.sin(time * 0.5 + f.bob) * 2.5, y: f.home.y + Math.sin(time * 0.8 + f.bob) * 0.6 };
  }
  function hide(f: Loose, dt: number, mates: readonly Mate[], alone: boolean): void {
    const hole = holeOf(f, f.to);
    Object.assign(f, { x: hole.x, y: hole.y, vx: 0, vy: 0 });
    f.left = mates.some((p) => gap(p, f) < SEES) ? 0 : f.left + dt;
    f.stir = mates.some((p) => gap(p, hole) < STIR.near) ? f.stir + dt : 0;
    if (f.left > SHY) Object.assign(f, { mood: 'calm', left: 0 });
    if (f.stir < STIR.after) return;
    f.bolts++;
    if (alone && f.bolts > BREATHLESS) return lose(f);
    go(f, other(f.to));
  }
  function swim(f: Loose, dt: number, to: Spot, speed: number, quick: number): void {
    const d = gap(to, f) || 1;
    const v = Math.min(speed, d * 8);
    f.vx += (((to.x - f.x) / d) * v - f.vx) * Math.min(1, dt * quick);
    f.vy += (((to.y - f.y) / d) * v - f.vy) * Math.min(1, dt * quick);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    pushOut(field.solid, f, 0, 0, SIZE * 0.7);
  }
  function move(f: Loose, dt: number, time: number, mates: readonly Mate[], alone: boolean): void {
    if (f.mood === 'hid') return hide(f, dt, mates, alone);
    if (f.mood === 'calm') {
      const to = calm(f, time, mates.filter((p) => gap(p, f) < SEES && clearLine(field.solid, p, f)), mates);
      return f.mood === 'calm' ? swim(f, dt, to, STROLL, 2) : undefined;
    }
    if (f.mood === 'torn') {
      // To and fro between the two, and neither is free.
      if ((f.left -= dt) <= 0) return go(f, taken(f, 0, mates) ? 1 : 0);
      return swim(f, dt, holeOf(f, Math.sin(time * 5 + f.bob) > 0 ? 1 : 0), LOST.speed, 7);
    }
    const hole = holeOf(f, f.to);
    if (gap(f, f.from) > COMMITS && taken(f, 0, mates) && taken(f, 1, mates)) return lose(f);
    if (gap(f, hole) < INSIDE) return void Object.assign(f, { mood: 'hid', left: 0, stir: 0 });
    swim(f, dt, hole, BOLTS, 9);
  }
  const canTake = (p: Mate, f: Loose): boolean => {
    if (f.mood !== 'torn') return false;
    const own = partySize(p.points);
    return Math.min(gap(lipsOf(p, p.dir, lean(p), own), f), gap(p, f)) < SIZE + own * 0.35 + 0.2;
  };
  return {
    get view() {
      return { all, flowers: spots.map((_, i): FlowerMood => (all.some((f) => f.mood === 'hid' && f.holes[f.to] === i) ? 'fish' : 'open')) };
    },
    get left() {
      return all.filter((f) => f.mood !== 'caught').length;
    },
    step(dt, time, mates, alone, { caught }) {
      for (const f of all) {
        if (f.mood === 'caught') continue;
        move(f, dt, time, mates, alone);
        const by = mates.find((p) => canTake(p, f));
        if (!by) continue;
        Object.assign(f, { mood: 'caught', vx: 0, vy: 0 });
        caught(by, f);
      }
    },
  };
}
