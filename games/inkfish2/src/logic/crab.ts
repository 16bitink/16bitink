/** The lantern crab: walks a stretch of seabed, hides from what can eat it, and pinches what cannot. */
import type { Point } from '../levels/types';

export type CrabMood = 'walk' | 'hide' | 'run' | 'threat' | 'pinch' | 'rest';
export interface Crab {
  readonly mood: CrabMood;
  /** Seconds left of this mood. Walking has no end of its own. */
  readonly left: number;
  readonly x: number;
  readonly dir: 1 | -1;
  /** Its own clock, for the steps. */
  readonly clock: number;
}
/** What it knows this frame. */
export interface CrabSense {
  /** Where you are along the seabed, and how far from you its middle is. */
  readonly youX: number;
  readonly gap: number;
  /** You can eat it. */
  readonly prey: boolean;
  /** You are in the water, awake and can be hurt. */
  readonly open: boolean;
  /** The size of the crab, and of you. */
  readonly size: number;
  readonly you: number;
}
/** The stretch of seabed it keeps to. */
export interface Track { readonly from: number; readonly to: number }

export const WARNING = 0.7;
export const PINCH = 0.3;
const REST = 1.7;
export const HIDE = 1.6;
/** It has to come out for this long before it can hide again: your moment. */
export const RUN = 2.4;
const SPOOKED = 3.2;
/** Units a second for a crab of size 0, and what size adds: small legs cannot keep up with big ones. */
const WALK_SPEED = [0.5, 0.45] as const;
const RUN_SPEED = [1, 1] as const;
/** You bite through a closed shell when you come at least this fast. */
export const CRACK_SPEED = 8.5;

export const crabAt = (x: number, dir: 1 | -1 = 1, clock = 0): Crab => ({ mood: 'walk', left: 0, x, dir, clock });
/** How near its middle your middle must be for the claws to get you. */
export const pinchReach = (size: number, you: number): number => size * 1.35 + you * 0.75;
/** It walks a few steps, stands, and walks again. */
export const steps = (c: Crab): boolean => c.mood === 'run' || (c.mood === 'walk' && Math.sin(c.clock * 1.3) > -0.35);
/** In its shell nothing gets it but a dash. */
export const shut = (c: Crab, speed: number): boolean => c.mood === 'hide' && speed < CRACK_SPEED;

function think(c: Crab, s: CrabSense): Crab {
  const over = c.left <= 0;
  const spooked = s.open && s.prey && s.gap < SPOOKED + s.you;
  const angry = s.open && !s.prey && s.gap < pinchReach(s.size, s.you) + 0.9;
  const away = s.youX > c.x ? -1 : 1;
  switch (c.mood) {
    case 'walk': return spooked ? { ...c, mood: 'hide', left: HIDE } : angry ? { ...c, mood: 'threat', left: WARNING } : c;
    case 'hide': return over ? (spooked ? { ...c, mood: 'run', left: RUN, dir: away } : { ...c, mood: 'walk' }) : c;
    case 'threat': return s.prey ? { ...c, mood: 'walk' } : over ? { ...c, mood: 'pinch', left: PINCH } : c;
    case 'pinch': return over ? { ...c, mood: 'rest', left: REST } : c;
    default: return over ? { ...c, mood: 'walk' } : c;
  }
}

export function stepCrab(c: Crab, dt: number, sense: CrabSense, { from, to }: Track): Crab {
  const next = think({ ...c, left: Math.max(0, c.left - dt), clock: c.clock + dt }, sense);
  if (!steps(next)) return next;
  const [least, more] = next.mood === 'run' ? RUN_SPEED : WALK_SPEED;
  const x = next.x + next.dir * (least + more * sense.size) * dt;
  // At the end of its stretch it turns round.
  if (x <= from) return { ...next, x: from, dir: 1 };
  if (x >= to) return { ...next, x: to, dir: -1 };
  return { ...next, x };
}

const STEP = 0.25;
/** The steepest seabed it walks on, and how far it goes from home. */
const STEEP = 0.8;
const ROAM = 4.5;
/** From its home to both sides, as far as the seabed is gentle and there is water above. `blocked` marks crystals. */
export function trackOf(floorAt: (x: number, y: number) => number, solid: (x: number, y: number) => number, [x, y]: Point, size: number, blocked: (x: number, y: number) => boolean = () => false): Track {
  const walk = (side: 1 | -1): number => {
    let at = x;
    let floor = floorAt(x, y);
    while (Math.abs(at - x) < ROAM) {
      const next = at + side * STEP;
      const under = floorAt(next, floor + 0.8);
      if (Math.abs(under - floor) > STEEP * STEP || solid(next, under + 1 + size * 0.5) < 0.5 || blocked(next, under + size)) break;
      at = next;
      floor = under;
    }
    return at;
  };
  return { from: walk(-1), to: walk(1) };
}
