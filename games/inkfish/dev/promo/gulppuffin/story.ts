import { clamp01, curveAt, ramp, window01, type Key } from '../short';

/**
 * "How did that fit a whole puffin": a goosefish (monkfish) lurks under a puffin
 * floating on a cold North Atlantic swell, lunges up through the surface and
 * swallows it head first, slowly, a heave at a time, the orange feet last.
 * No game HUD: the goosefish is not a player fish. Beats (24 s, a loop):
 *
 *   0     frame 1: the puffin afloat, the goosefish below it, shut mouth, lure swaying; "fits or not?"
 *   1.7   the puffin preens; the goosefish creeps in under it
 *   3.7   it draws back; 4.2 LUNGE; 4.35 the puffin's "!"; 4.55 it breaks the surface (splash)
 *   4.9   the bite: the puffin goes in head first; heaves at 5.95, 7.15, 8.3
 *   8.3   only the orange feet stick out, kicking; 8.85 GULP; a puffin-shaped bulge in the belly
 *   9.2   "how did THAT fit"; it sinks back, the bulge settles
 *  13.2   the fact line; the bulge goes down as it digests
 *  19.6   the next puffin paddles in; 22.8 "fits or not?" is back, which is frame 1.
 *
 * Screen px; the waterline is WATER_Y. The fish is drawn in its own units (goosefish.ts),
 * K_FISH px each, with the mouth's tip as its origin, facing right.
 */

export const LOOP_S = 24;
export const WATER_Y = 880;
export const K_FISH = 0.8;
/** The puffin's own units (puffin/art/puffin.ts) to screen px, and its feet-to-crown length in its own units. */
export const K_BIRD = 1.0;
export const BIRD_LEN = (296 * K_BIRD) / K_FISH;

export const LUNGE_AT = 4.2;
export const ALARM_AT = 4.35;
export const SURFACE_AT = 4.55;
export const BITE_AT = 4.9;
export const HEAVES: readonly number[] = [5.95, 7.15, 8.3];
export const GULP_AT = 8.85;
/** From here the puffin is placed by the jaws (before it is sucked in from the water). */
export const HELD_FROM = 4.85;
export const SINK_AT = 9.3;
export const ARRIVE_FROM = 19.6;
export const ARRIVE_AT = 22.6;

// ---------------------------------------------------------------- the goosefish

export interface FishPose {
  /** Screen position of the mouth's tip (the drawing's origin), px. */
  readonly x: number;
  readonly y: number;
  /** Radians, negative is nose up. */
  readonly tilt: number;
  /** The lower jaw's opening, radians. */
  readonly jaw: number;
  /** Tail and fin sway, -1..1. */
  readonly sway: number;
  /** The belly's swelling, 0..1.2. */
  readonly bulge: number;
  /** The lure's swing, radians. */
  readonly lure: number;
  /** 0 eye ahead .. 1 eye up at the puffin. */
  readonly look: number;
}

const TWO_PI = Math.PI * 2;
/** The lurk: where the goosefish waits, nose up a little, under the puffin's place. */
const LURK = { x: 905, y: 1045, tilt: -0.07 } as const;

const FX: readonly Key[] = [
  { t: 0, at: LURK.x, rate: 4 }, { t: 1.7, at: LURK.x + 8, rate: 0 }, { t: 3.7, at: 830, rate: -20 }, { t: 4.1, at: 880, rate: 0 },
  { t: 4.55, at: 700, rate: -300 }, { t: 5.2, at: 690, rate: 0 }, { t: 8.7, at: 694, rate: 0 }, { t: 9.5, at: 760 }, { t: 11.5, at: LURK.x - 10, rate: 0 },
  { t: LOOP_S, at: LURK.x, rate: 4 },
];
const FY: readonly Key[] = [
  { t: 0, at: LURK.y, rate: 0 }, { t: 1.7, at: LURK.y - 6, rate: 0 }, { t: 3.7, at: 1010, rate: -10 }, { t: 4.1, at: 1090, rate: 0 }, { t: 4.55, at: 700, rate: -900 },
  { t: 5.2, at: 680, rate: 0 }, { t: 8.7, at: 688, rate: 0 }, { t: 9.5, at: 900 }, { t: 11.5, at: LURK.y + 10, rate: 0 }, { t: LOOP_S, at: LURK.y, rate: 0 },
];
const TILT: readonly Key[] = [
  { t: 0, at: LURK.tilt, rate: 0 }, { t: 1.7, at: LURK.tilt, rate: 0 }, { t: 3.7, at: 0.12, rate: 0 }, { t: 4.1, at: 0.16, rate: 0 }, { t: 4.55, at: -0.95, rate: 0 },
  { t: 5.2, at: -0.98, rate: 0 }, { t: 8.7, at: -0.96, rate: 0 }, { t: 9.5, at: -0.5 }, { t: 11.5, at: LURK.tilt, rate: 0 }, { t: LOOP_S, at: LURK.tilt, rate: 0 },
];
/** Shut, ajar as it draws back, then wide for the strike, working the puffin in, snapped shut on the gulp. */
const JAW: readonly Key[] = [
  { t: 0, at: 0, rate: 0 }, { t: 3.9, at: 0, rate: 0 }, { t: 4.2, at: 0.1, rate: 0 }, { t: 4.55, at: 1.08, rate: 0 }, { t: 5.0, at: 1.08, rate: 0 },
  { t: 8.5, at: 1.0, rate: 0 }, { t: GULP_AT - 0.04, at: 0.9, rate: 0 }, { t: GULP_AT + 0.14, at: 0, rate: 0 }, { t: LOOP_S, at: 0, rate: 0 },
];

export function fishJaw(t: number): number {
  const heave = Math.max(0, ...HEAVES.map((h) => 0.1 * (ramp(t, h - 0.3, h - 0.05) - ramp(t, h + 0.05, h + 0.3))));
  return Math.max(0, curveAt(JAW, t).at - (t > BITE_AT && t < GULP_AT - 0.1 ? heave : 0));
}

/** The puffin-shaped swelling: up at the gulp with a wobble, going down as it digests, gone by the time the next puffin comes. */
export function bulgeAt(t: number): number {
  if (t < GULP_AT) return 0;
  const s = t - GULP_AT;
  return (1 + 0.14 * Math.exp(-5 * s) * Math.sin(16 * s)) * ramp(t, GULP_AT, GULP_AT + 0.5) * (1 - ramp(t, 14.5, 19.2));
}

export function fishAt(t: number): FishPose {
  return {
    x: curveAt(FX, t).at,
    y: curveAt(FY, t).at + 4 * Math.sin((TWO_PI * 8 * t) / LOOP_S),
    tilt: curveAt(TILT, t).at,
    jaw: fishJaw(t),
    sway: Math.sin((TWO_PI * 16 * t) / LOOP_S) * (t > LUNGE_AT && t < SINK_AT + 0.6 ? 0.4 : 1),
    bulge: bulgeAt(t),
    lure: 0.35 * Math.sin((TWO_PI * 12 * t) / LOOP_S),
    look: 1 - ramp(t, 9, 9.6) + ramp(t, 11.4, 12),
  };
}

// ---------------------------------------------------------------- the puffin

export interface BirdPose {
  /** Where its feet are, screen px, and the turn that points its head along (sin a, -cos a). */
  readonly x: number;
  readonly y: number;
  readonly a: number;
  /** 'afloat' or 'held' in the jaws. */
  readonly held: boolean;
  /** Head dip and look, for the afloat bird. */
  readonly dip: number;
  readonly gape: number;
}

/** The floating puffin's head angle (about level, a little up) and where its middle sits. */
const FLOAT_A = 1.15;
const FLOAT_AT = { x: 640, y: WATER_Y - 70 } as const;
const FEET_FROM_MIDDLE = 125 * K_BIRD;
export const bobAt = (t: number): number => 7 * Math.sin((TWO_PI * 8 * t) / LOOP_S);

/** The held bird's distance from the mouth tip along the fish axis, in fish units (feet), negative while the feet are still outside. */
const SLIDE: readonly Key[] = [
  { t: HELD_FROM, at: -BIRD_LEN * 1.35, rate: 0 }, { t: 5.45, at: -BIRD_LEN * 1.0, rate: 0 }, { t: HEAVES[0]! + 0.15, at: -BIRD_LEN * 0.74, rate: 0 },
  { t: 6.6, at: -BIRD_LEN * 0.7, rate: 0 }, { t: HEAVES[1]! + 0.15, at: -BIRD_LEN * 0.4, rate: 0 }, { t: 7.8, at: -BIRD_LEN * 0.36, rate: 0 },
  { t: HEAVES[2]! + 0.2, at: -BIRD_LEN * 0.08, rate: 0 }, { t: 8.65, at: -BIRD_LEN * 0.04, rate: 0 }, { t: GULP_AT + 0.12, at: BIRD_LEN * 0.95, rate: 0 },
];
/** How far the bird sits off the mouth's line towards the lower jaw, fish units. */
export const HELD_OFFSET = 135;

export const slideAt = (t: number): number => curveAt(SLIDE, t).at;
export const birdGone = (t: number): boolean => t >= GULP_AT + 0.14 && t < ARRIVE_FROM;

/** A point of the fish's drawing (fish units, mouth tip at 0,0, facing right) on screen. */
export function fishToScreen(f: FishPose, p: { readonly x: number; readonly y: number }): { x: number; y: number } {
  const [c, s] = [Math.cos(f.tilt), Math.sin(f.tilt)];
  return { x: f.x + K_FISH * (p.x * c - p.y * s), y: f.y + K_FISH * (p.x * s + p.y * c) };
}

const heldPose = (t: number): BirdPose => {
  const f = fishAt(t);
  const feet = fishToScreen(f, { x: -slideAt(t), y: HELD_OFFSET });
  return { ...feet, a: 1.5 * Math.PI + f.tilt, held: true, dip: 0, gape: 0.1 };
};

const floatPose = (t: number, from: number): BirdPose => {
  const dir = { x: Math.sin(FLOAT_A), y: -Math.cos(FLOAT_A) };
  const mid = { x: from, y: FLOAT_AT.y + bobAt(t) };
  // It preens: the head dips to the water twice, then looks round.
  const dip = Math.max(0, Math.sin((TWO_PI * 5 * t) / LOOP_S)) ** 3;
  return { x: mid.x - dir.x * FEET_FROM_MIDDLE, y: mid.y - dir.y * FEET_FROM_MIDDLE, a: FLOAT_A, held: false, dip, gape: 0.05 + 0.05 * dip };
};

/** The puffin: afloat (the next one paddles in from the right at the end), pulled in off the water by the strike, then in the jaws; null once swallowed. */
export function birdAt(t: number): BirdPose | null {
  if (birdGone(t)) return null;
  if (t >= ARRIVE_FROM) return floatPose(t, FLOAT_AT.x + 700 * (1 - ramp(t, ARRIVE_FROM, ARRIVE_AT)));
  if (t >= HELD_FROM) return heldPose(t);
  const here = floatPose(t, FLOAT_AT.x);
  if (t >= LUNGE_AT) {
    // Startled: it hops and turns as the fish rises, then is sucked in.
    const h = heldPose(HELD_FROM);
    const u = ramp(t, LUNGE_AT + 0.1, HELD_FROM);
    return { ...here, x: here.x + (h.x - here.x) * u, y: here.y + (h.y - here.y) * u - 40 * Math.sin(Math.PI * u), a: here.a + (h.a - here.a) * u, gape: 0.6 * ramp(t, ALARM_AT, ALARM_AT + 0.15) };
  }
  return here;
}

/** The "!" over the puffin as the fish rises. */
export const alarmAt = (t: number): number => (t < ALARM_AT ? 0 : Math.min(1, ramp(t, ALARM_AT, ALARM_AT + 0.1)) * (1 - ramp(t, 5.6, 5.9)));

/** Feet kicking in the air once only they are left. */
export const kickAt = (t: number): number => (t > HEAVES[2]! - 0.1 && t < GULP_AT ? Math.sin((t - 8.2) * 30) : 0);

/** Camera shake on the splash and the gulp. */
export function shake(t: number): { readonly x: number; readonly y: number } {
  const hit = (at: number, size: number): number => (t >= at && t < at + 0.35 ? size * Math.exp(-9 * (t - at)) * Math.sin(70 * (t - at)) : 0);
  const s = hit(SURFACE_AT, 12) + hit(GULP_AT, 16);
  return { x: s, y: 0.6 * s };
}

// ---------------------------------------------------------------- words

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  /** Shown over [from, to] seconds, fading at both ends; may run past the loop's ends, wrapping round. */
  readonly from: number;
  readonly to: number;
}

const CAPTION_FADE = 0.3;
export function captionAlpha(c: Caption, t: number): number {
  return Math.max(...[-LOOP_S, 0, LOOP_S].map((shift) => window01(t + shift, c.from, c.to, CAPTION_FADE)));
}
export { clamp01 };
