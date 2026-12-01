import { lerp, ramp, window01 } from '../short';
import { DRIFT, TILT } from './path';
import { type AH, JOINTS } from './shape';
import { GULP_AT, headU, HEAVES, LOOK_UP_AT, LOOP_S, NEXT_EGRET_AT, SCISSORS_AT, seam, SLURP_AT, SPOT_AT, STRIKE_AT } from './story';

/**
 * The great egret's poses (story.ts has the beats). Angles are in its own
 * frame: 0 along its axis towards the head, positive turning up.
 */

/** The neck, a cubic from its root on the breast through c1, c2 to the back of the head; the head's heading. */
export interface NeckPose {
  readonly c1: AH;
  readonly c2: AH;
  readonly head: AH;
  readonly ang: number;
}

/** A leg from its knee: the bare shin (tibiotarsus), the shank (tarsometatarsus) and the foot's heading. */
export interface LegPose {
  readonly tibia: number;
  readonly tarsus: number;
  readonly foot: number;
  /** Where the visible leg starts: the knee, or the lips once the knee is in; and how much of it is in the mouth. */
  readonly root: AH;
  readonly eaten: number;
}

export interface EgretPose {
  /** The tail's tip in the world, and the axis's tilt (head end down when positive, as the path runs). */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly neck: NeckPose;
  /** Wings: how far open (0 folded .. 1), and their beat (radians). */
  readonly wing: number;
  readonly flap: number;
  readonly near: LegPose;
  readonly far: LegPose;
  readonly alarm: boolean;
  /** How far it is lifted off the ground (world units), and its shadow, 0 .. 1. */
  readonly lifted: number;
  readonly shadow: number;
}

/** The shin, the shank, world units. */
export const TIBIA = 230;
export const TARSUS = 250;
/** The standing bird's tilt: breast a little up. */
const STAND_TILT = -0.1;

const neckPose = (c1: AH, c2: AH, head: AH, ang: number): NeckPose => ({ c1, c2, head, ang });
/** Frame 1: stretched up, the bill pointing away. */
const STRETCH = neckPose({ a: 545, h: 175 }, { a: 370, h: 285 }, { a: 440, h: 420 }, TILT + 0.12);
/** Standing, the neck in its resting S. */
const REST = neckPose({ a: 548, h: 150 }, { a: 452, h: 222 }, { a: 522, h: 300 }, -0.22);
/** Fishing: the neck out over the water, the bill down. */
const PEER = neckPose({ a: 570, h: 125 }, { a: 600, h: 175 }, { a: 655, h: 180 }, -0.78);
/** Folded back on itself, the head tucked on its shoulders, the bill down its breast. */
const FOLDED = neckPose({ a: 430, h: 150 }, { a: 320, h: 190 }, { a: 400, h: 178 }, -0.34);

const mixAH = (p: AH, q: AH, u: number): AH => ({ a: lerp(p.a, q.a, u), h: lerp(p.h, q.h, u) });
const mixNeck = (p: NeckPose, q: NeckPose, u: number): NeckPose =>
  neckPose(mixAH(p.c1, q.c1, u), mixAH(p.c2, q.c2, u), mixAH(p.head, q.head, u), lerp(p.ang, q.ang, u));

/** Its head jerking about as it struggles, from frame 1 until it's folded. */
function struggle(n: NeckPose, s: number): NeckPose {
  const k = ramp(s, 0, 0.25) * (1 - ramp(s, 1.7, 2));
  const head = { a: n.head.a + 14 * k * Math.sin(2 * Math.PI * 2.6 * s), h: n.head.h + 12 * k * Math.sin(2 * Math.PI * 1.9 * s + 1) };
  return { ...n, head, ang: n.ang + 0.1 * k * Math.sin(2 * Math.PI * 2.6 * s + 0.6) };
}

// ---------------------------------------------------------------- wings

/** Half open from the strike, beating, folded before the second heave. */
const wingOpen = (s: number): number => (s < 0 ? 0.8 * ramp(s, -0.3, 0) : 0.8 * (1 - ramp(s, 1.35, 1.85)));
const wingBeat = (s: number): number => 0.3 * Math.sin(2 * Math.PI * 2.2 * s);

// ---------------------------------------------------------------- legs

const down = (tilt: number): number => -Math.PI / 2 + tilt;
type Angles = Pick<LegPose, 'tibia' | 'tarsus' | 'foot'>;

const standing = (tilt: number, near: boolean): Angles => ({
  tibia: down(tilt) - (near ? 0.32 : 0.2),
  tarsus: down(tilt) + (near ? 0.14 : 0.04),
  foot: tilt + (near ? 0.04 : -0.06),
});

/** Running on air: the shin swinging, the ankle folding and kicking out. */
function running(p: number, tilt: number): Angles {
  const tibia = down(tilt) - 0.12 + 0.4 * Math.sin(p);
  const tarsus = tibia + 0.42 + 0.26 * (1 + Math.cos(p));
  return { tibia, tarsus, foot: tarsus + 0.78 + 0.2 * Math.cos(p) };
}

/** Pressed out in front once it's tipped into the mouth: paddling, then the scissor kick. */
function outFront(t: number, near: boolean): Angles {
  const side = near ? 1 : -1;
  const paddle = 0.16 * Math.sin(2 * Math.PI * 1.7 * t + (near ? 0 : Math.PI)) * (1 - ramp(t, SCISSORS_AT - 0.1, SCISSORS_AT));
  const s = t - SCISSORS_AT;
  const scissor = s > 0 && s < 0.42 ? 0.5 * side * Math.sin(2 * Math.PI * 2.4 * s) * Math.sin((Math.PI * s) / 0.42) : 0;
  const tibia = (near ? -0.12 : -0.22) + paddle + 0.4 * scissor;
  const tarsus = (near ? -0.02 : -0.1) + paddle * 1.4 + scissor;
  return { tibia, tarsus, foot: tarsus + 0.32 };
}

const mixAngles = (p: Angles, q: Angles, u: number): Angles => ({ tibia: lerp(p.tibia, q.tibia, u), tarsus: lerp(p.tarsus, q.tarsus, u), foot: lerp(p.foot, q.foot, u) });

/** How much of a leg is in the mouth: its shin slides in with the body, then the slurp takes the rest. */
const eatenOf = (rim: number, hip: number): number => 0.5 * Math.max(0, Math.min(rim, 756) - hip) + 2.6 * Math.max(0, rim - 756);

function legOf(t: number, near: boolean, rim: number): LegPose {
  const hip = near ? JOINTS.hipNear : JOINTS.hipFar;
  const s = seam(t);
  const run = running(2 * Math.PI * 2.8 * s + (near ? 0.9 : 0.9 + Math.PI), TILT);
  const front = t < GULP_AT ? outFront(t, near) : run;
  const angles = s < 0 ? mixAngles(standing(STAND_TILT, near), run, ramp(s, -0.42, 0)) : mixAngles(run, front, ramp(t, 3.45, 4.05));
  const inMouth = ramp(rim, hip.a, 560);
  const root = { a: Math.max(hip.a, rim + 6), h: lerp(hip.h, near ? -14 : -26, inMouth) };
  return { ...angles, root, eaten: eatenOf(rim, hip.a) };
}

/** A leg that isn't in any mouth. */
const freeLeg = (angles: Angles, near: boolean): LegPose => ({ ...angles, root: near ? JOINTS.hipNear : JOINTS.hipFar, eaten: 0 });

// ---------------------------------------------------------------- the two egrets

/** How high it has sprung off the ground by frame 1, as the jaws close on it. */
const SPRING = 75;

/** How far below its tail the ground lies, world units: where a standing egret's feet are. */
export const GROUND_DROP = 520;

function swallowedEgret(t: number): EgretPose {
  const rim = headU(t);
  const neck = mixNeck(struggle(STRETCH, t), FOLDED, ramp(t, 1.95, 2.65));
  const bounce = HEAVES.reduce((sum, h) => sum + 14 * window01(t, h - 0.05, h + 0.35, 0.15), 0);
  return {
    x: 0, y: 0, tilt: TILT, neck,
    wing: wingOpen(t), flap: wingBeat(t),
    near: legOf(t, true, rim), far: legOf(t, false, rim),
    alarm: true,
    lifted: SPRING + 55 * ramp(t, 0.6, 1.15) + bounce + 60 * ramp(t, SLURP_AT - 0.6, SLURP_AT),
    shadow: 1 - ramp(rim, 520, 760),
  };
}

function nextEgret(t: number): EgretPose {
  const s = seam(t);
  const tilt = lerp(STAND_TILT, TILT, ramp(t, SPOT_AT, STRIKE_AT + 0.1));
  // Standing still: a breath, out over the water to fish, back up; it hears the snake, then sees it.
  const breathe = { ...REST, head: { a: REST.head.a, h: REST.head.h + 6 * Math.sin(2 * Math.PI * 0.8 * t) } };
  const fish = window01(t, 9.3, 10.75, 0.4);
  const bob = 10 * Math.sin(2 * Math.PI * 1.3 * t) * window01(t, 9.6, 10.4, 0.2);
  const peer = { ...PEER, head: { a: PEER.head.a + bob, h: PEER.head.h - Math.abs(bob) } };
  const heard = { ...REST, head: { a: REST.head.a - 10, h: REST.head.h + 30 }, ang: REST.ang + 0.2 };
  let neck = mixNeck(breathe, peer, fish);
  neck = mixNeck(neck, heard, ramp(t, LOOK_UP_AT, LOOK_UP_AT + 0.2));
  neck = mixNeck(neck, struggle(STRETCH, s), ramp(t, SPOT_AT, STRIKE_AT));
  const leg = (near: boolean): LegPose =>
    s < -0.42 ? freeLeg(standing(STAND_TILT, near), near) : legOf(t, near, -1000);
  return {
    x: DRIFT.x, y: DRIFT.y, tilt, neck,
    wing: wingOpen(s), flap: wingBeat(s),
    near: leg(true), far: leg(false),
    alarm: t >= SPOT_AT - 0.1,
    lifted: SPRING * ramp(s, -0.4, 0),
    shadow: 1,
  };
}

/** The egret in play at time t, if any. */
export function egretAt(t: number): EgretPose | null {
  if (t < GULP_AT - 0.02) return swallowedEgret(t);
  return t >= NEXT_EGRET_AT && t <= LOOP_S ? nextEgret(t) : null;
}
