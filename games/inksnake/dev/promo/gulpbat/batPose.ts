import { curveAt, type Key, lerp, ramp } from '../short';
import { DRIFT, pathAt, TILT } from '../gulphen/path';
import type { Pt } from '../sprites';
import { unturn } from './camera';
import { BAT_K } from './batShape';
import { fanAt, flapUp, foldAt, GULP_AT, HEAVES, jawsAt, MEAL_U, rimOnMeal, KICK_AT, LOOP_S, mealRim, NEXT_AT, STRIKE_AT, TRAIL, wingIn } from './story';
import { PERIOD } from '../gulphen/path';

/**
 * The bat in play: where it is, how its wings are held and how far the lips
 * have it. Caught, it beats its wings on, frantic, until the heaves fold them
 * back along its sides; the folded wingtips flick once and are slurped in.
 * The next one flies in low over the floor, nose first, and flutters on the
 * spot in front of the reared snake: frame 1's wings, mid-beat.
 */
export interface BatPose {
  /** Its nose in the world, and its axis's tilt (as the path's row). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly fold: number;
  /** Where the wings are in their beat, 0 the downstroke .. 1 the top of the upstroke. */
  readonly up: number;
  readonly alarm: boolean;
  /** How high it flies, 0 in the snake's jaws on the ground .. 1 flying in: how far its shadow falls. */
  readonly lift: number;
  /** A shudder at a heave, 0 .. 1. */
  readonly shudder: number;
  /** The lips along it (art units from the nose; −Infinity when it's free), and their gape there (art units). */
  readonly rim: number;
  readonly gape: number;
  /** World units each wing has been slurped in past the lips, and how far its folded fingertips trail. */
  readonly wingIn: Readonly<Record<-1 | 1, number>>;
  readonly trail: Readonly<Record<-1 | 1, number>>;
  readonly fan: Readonly<Record<-1 | 1, number>>;
  /** The folded wingtips' last flick, 0 .. 1. */
  readonly flick: number;
}

export const heaveAt = (t: number): number => Math.max(0, ...HEAVES.map((h) => Math.sin(Math.PI * Math.min(1, Math.max(0, (t - h + 0.05) / 0.35)))));

const HELD_LIFT = 0.3;
/** The bat's nose in the world: on the row, MEAL_U along the path. */
const NOSE = pathAt(MEAL_U);

function caughtBat(t: number): BatPose {
  const flick = t > KICK_AT - 0.2 && t < KICK_AT + 0.15 ? Math.sin(((t - KICK_AT + 0.2) / 0.35) * Math.PI) : 0;
  return {
    x: NOSE.x, y: NOSE.y, tilt: TILT, fold: foldAt(t), up: flapUp(t), alarm: true,
    lift: HELD_LIFT * (1 - ramp(t, BITE_LOW[0], BITE_LOW[1])) + 0.12 * ramp(t, BITE_LOW[0], BITE_LOW[1]),
    shudder: heaveAt(t), rim: mealRim(t) / BAT_K, gape: jawsAt(t).tipTop / BAT_K,
    wingIn: { [-1]: wingIn(t, -1), [1]: wingIn(t, 1) }, trail: TRAIL, fan: { [-1]: fanAt(t, -1), [1]: fanAt(t, 1) }, flick,
  };
}
const BITE_LOW = [0.75, 1.4] as const;

/** The next one flying in along the row, nose first: how far short of its spot it still is (world units). */
const FLY: readonly Key[] = [
  { t: NEXT_AT, at: -1300, rate: 640 },
  { t: 9.5, at: -200, rate: 320 },
  { t: 10.0, at: 0, rate: 0 },
  { t: LOOP_S, at: 0, rate: 0 },
];
/** It comes in from the left of the screen, from a little below its spot: clear of the caption line at the top. */
const FROM = (() => {
  const d = unturn({ x: -0.95, y: 0.32 });
  const l = Math.hypot(d.x, d.y);
  return { x: d.x / l, y: d.y / l };
})();

function nextBat(t: number): BatPose {
  const run = curveAt(FLY, t).at;
  // It rises and dips with each beat while it flies; fluttering on the spot it holds its height.
  const bob = 14 * Math.sin(2 * Math.PI * 4.5 * t + 1.2) * (1 - ramp(t, 9.5, 10.0));
  const striking = t > STRIKE_AT;
  return {
    x: NOSE.x + DRIFT.x - run * FROM.x, y: NOSE.y + DRIFT.y - run * FROM.y + bob,
    tilt: TILT, fold: 0, up: flapUp(t), alarm: t >= 10.0,
    lift: lerp(1, HELD_LIFT, ramp(t, 8.6, 10.0)), shudder: 0,
    rim: striking ? (rimOnMeal(t) - PERIOD) / BAT_K : -Infinity, gape: jawsAt(t).tipTop / BAT_K,
    wingIn: { [-1]: 0, [1]: 0 }, trail: TRAIL, fan: { [-1]: 0, [1]: 0 }, flick: 0,
  };
}

/** The bat in play at time t, if any. */
export function batAt(t: number): BatPose | null {
  if (t < GULP_AT - 0.02) return caughtBat(t);
  return t >= NEXT_AT ? nextBat(t) : null;
}

/** A place on the bat, art units (x along it from the nose, forwards positive; y across, down positive), in the world. */
export function batPoint(b: BatPose, p: Pt): Pt {
  const [c, s] = [Math.cos(-b.tilt), Math.sin(-b.tilt)];
  const [x, y] = [p.x * BAT_K, p.y * BAT_K];
  return { x: b.x + x * c - y * s, y: b.y + x * s + y * c };
}

/** Where its "!" goes: above its head, in front of the raised wing. */
export const alarmAnchor = (b: BatPose): Pt => batPoint(b, { x: -3, y: -24 });
