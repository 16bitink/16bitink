import { lerp, ramp, window01 } from '../short';
import { DRIFT, TILT } from './path';
import { GULP_AT, headU, HEAVES, LOOK_UP_AT, LOOP_S, NEXT_BIRD_AT, seam, SPOT_AT, STRIKE_AT } from './story';

/**
 * The rhinoceros hornbill's poses (story.ts has the beats). The bird is the
 * game's own drawing from above (HORNBILL_ART): wings spread and beating
 * while it's held, folded once it's going in, then, on the forest floor,
 * standing, pecking at the leaf litter and startled into a hop.
 */
export type HornbillSprite = 'fly0' | 'fly1' | 'hop' | 'stand' | 'peck';

export interface HornbillPose {
  /** The tail's tip in the world, and the axis's tilt (head end down when positive, as the path runs). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly sprite: HornbillSprite;
  /** A turn of the whole bird about its middle (radians), and a sideways jerk (world units). */
  readonly rock: number;
  readonly jerk: number;
  readonly alarm: boolean;
  /** How far it is lifted off the ground (world units), and its shadow, 0 .. 1. */
  readonly lifted: number;
  readonly shadow: number;
}

/** The standing bird's tilt: breast a little up. */
const STAND_TILT = -0.1;
/** How high it has sprung off the ground by frame 1, as the jaws close on it. */
const SPRING = 75;
/** Wing beats a second. */
const BEAT_HZ = 6;

const beat = (s: number): HornbillSprite => (Math.floor(s * BEAT_HZ + 100) % 2 === 0 ? 'fly0' : 'fly1');

function swallowedBird(t: number): HornbillPose {
  const rim = headU(t);
  const s = t;
  const fight = 1 - ramp(t, 1.5, 2.1);
  const bounce = HEAVES.reduce((sum, h) => sum + 14 * window01(t, h - 0.05, h + 0.35, 0.15), 0);
  const sprite: HornbillSprite = t < 1 ? beat(s) : t < 1.6 ? 'hop' : 'stand';
  return {
    x: 0, y: 0, tilt: TILT, sprite,
    rock: 0.07 * Math.sin(2 * Math.PI * 3.1 * s) * fight,
    jerk: 12 * Math.sin(2 * Math.PI * 2.3 * s + 1) * fight,
    alarm: true,
    lifted: SPRING + 55 * ramp(t, 0.6, 1.15) + bounce,
    shadow: 1 - ramp(rim, 520, 760),
  };
}

function nextBird(t: number): HornbillPose {
  const s = seam(t);
  const tilt = lerp(STAND_TILT, TILT, ramp(t, SPOT_AT, STRIKE_AT + 0.1));
  // Foraging on the floor: still, then bobbing down to peck, up again; it hears the snake, then sees it, then bolts.
  const pecking = window01(t, 9.2, 10.75, 0.1) > 0.5 && Math.sin(2 * Math.PI * 1.7 * t) > -0.2;
  const sprite: HornbillSprite = s >= -0.42
    ? beat(s)
    : t >= SPOT_AT ? 'hop' : pecking ? 'peck' : 'stand';
  const startle = window01(t, SPOT_AT - 0.05, SPOT_AT + 0.3, 0.12) * 18;
  const fight = ramp(t, STRIKE_AT, LOOP_S);
  return {
    x: DRIFT.x, y: DRIFT.y, tilt, sprite,
    rock: 0.07 * Math.sin(2 * Math.PI * 3.1 * s) * fight,
    jerk: 12 * Math.sin(2 * Math.PI * 2.3 * s + 1) * fight,
    alarm: t >= SPOT_AT - 0.1,
    lifted: SPRING * ramp(s, -0.4, 0) + startle,
    shadow: 1,
  };
}

/** The hornbill in play at time t, if any. */
export function hornbillAt(t: number): HornbillPose | null {
  if (t < GULP_AT - 0.02) return swallowedBird(t);
  return t >= NEXT_BIRD_AT && t <= LOOP_S ? nextBird(t) : null;
}

export const LOOKING_UP_AT = LOOK_UP_AT;
