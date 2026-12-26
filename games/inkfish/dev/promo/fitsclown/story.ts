import { FANG_LEN, inMouth, lipTips, mouthFrame, type FangLook, type Pt } from '../fitsornot/fang';
import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import type { AnemoneMood } from './anemone';
import { ANEMONE, PAN } from './stage';

/**
 * "Fits Or Not?" episode 3 (docs/series-fits-or-not.md): Fang the viperfish
 * and the clownfish the viewers voted for. The outcome is new: the meal
 * hides, and its home stings. Silent, 13.5 s.
 *
 *   0      frame 1: the clownfish gripped by the tail in Fang's jaws, big and cheeky; "fits or not?"
 *   1.2    it wriggles; 1.8 pops out, loops over and dives (the camera follows) into its anemone
 *   2.9    only its eyes peek out; Fang grins
 *   3.75   he charges in, mouth first; 4.0 ZAP: sparks from the tentacles; 4.7 he backs out, lips puffed up like sausages
 *   5.0    "NOPE."; 6.45 "anemone 1, Fang 0"
 *   7.9    the clownfish lounges on the tentacles and tickles them: the fact
 *   10.85  Fang already dreams of the next meal: a duck's silhouette, "next: ???"
 *   11.9   the clownfish strolls out, far too sure of itself, eyes shut, and backs into his teeth: frame 1.
 */
export const LOOP_S = 13.5;

export const POP_AT = 1.8;
export const FREE_AT = POP_AT + 0.1;
export const HIDDEN_AT = 2.72;
export const CHARGE_AT = 3.78;
export const ZAP_AT = 4.0;
export const BACK_OUT_AT = 4.68;
export const LOUNGE_AT = 7.75;
export const DREAM = { from: 10.85, to: 12.35 } as const;
export const STROLL_AT = 11.85;
/** From here it is drawn between his jaws again. */
export const AT_LIPS = 12.95;
export const SNAP_AT = 13.2;

const TAU = Math.PI * 2;
const GRIP_JAW = 1.86;
const pulse = (t: number, at: number, len: number): number => (t > at && t < at + len ? Math.sin((Math.PI * (t - at)) / len) : 0);
/** Whole cycles a loop, so everything that idles meets itself at the loop point. */
const idle = (t: number, cycles: number, phase = 0): number => Math.sin((TAU * cycles * t) / LOOP_S + phase);

/** How far down the camera looks, px. */
export const camAt = (t: number): number => PAN * (ramp(t, 1.95, 2.75) - ramp(t, 11.95, 12.95));

// ---------------------------------------------------------------- Fang

const NOSE_X: readonly Key[] = [
  { t: 0, at: 440, rate: 0 }, { t: POP_AT, at: 440, rate: 0 }, { t: 2.05, at: 385, rate: 0 }, { t: 2.8, at: 345, rate: 0 }, { t: 3.45, at: 335, rate: 0 },
  { t: CHARGE_AT - 0.04, at: 255, rate: 0 }, { t: ZAP_AT, at: 590, rate: 300 }, { t: 4.1, at: 605, rate: 0 }, { t: BACK_OUT_AT, at: 590, rate: 0 },
  { t: 5.05, at: 325, rate: 0 }, { t: 6.4, at: 345, rate: 0 }, { t: 11.7, at: 345, rate: 0 }, { t: 12.9, at: 352, rate: 0 }, { t: SNAP_AT, at: 340, rate: 0 },
  { t: 13.34, at: 452, rate: 0 }, { t: LOOP_S, at: 440, rate: 0 },
];
const NOSE_Y: readonly Key[] = [
  { t: 0, at: 760, rate: 0 }, { t: POP_AT, at: 760, rate: 0 }, { t: 2.8, at: 720, rate: 0 }, { t: 3.45, at: 720, rate: 0 },
  { t: CHARGE_AT - 0.04, at: 660, rate: 0 }, { t: ZAP_AT, at: 830, rate: 200 }, { t: 4.1, at: 840, rate: 0 }, { t: BACK_OUT_AT, at: 830, rate: 0 },
  { t: 5.05, at: 745, rate: 0 }, { t: 11.7, at: 755, rate: 0 }, { t: 12.9, at: 760, rate: 0 }, { t: LOOP_S, at: 760, rate: 0 },
];
const TILT: readonly Key[] = [
  { t: 0, at: 0, rate: 0 }, { t: POP_AT, at: 0, rate: 0 }, { t: 2.05, at: 0.1, rate: 0 }, { t: 2.8, at: -0.14, rate: 0 }, { t: 3.45, at: -0.14, rate: 0 },
  { t: CHARGE_AT - 0.04, at: -0.1, rate: 0 }, { t: ZAP_AT, at: -0.36, rate: 0 }, { t: BACK_OUT_AT, at: -0.32, rate: 0 },
  { t: 5.05, at: 0.05, rate: 0 }, { t: 6.4, at: -0.05, rate: 0 }, { t: 10.9, at: -0.05, rate: 0 }, { t: 11.3, at: 0.05, rate: 0 },
  { t: 12.6, at: 0, rate: 0 }, { t: LOOP_S, at: 0, rate: 0 },
];
const JAW: readonly Key[] = [
  { t: 0, at: GRIP_JAW, rate: 0 }, { t: 1.2, at: GRIP_JAW, rate: 0 }, { t: POP_AT, at: GRIP_JAW + 0.12, rate: 0 }, { t: 1.95, at: 0.05, rate: 0 },
  { t: 2.25, at: 0.05, rate: 0 }, { t: 2.45, at: 0.7, rate: 0 }, { t: 2.95, at: 0.2, rate: 0 }, { t: 3.45, at: 0.3, rate: 0 },
  { t: CHARGE_AT, at: 2.3, rate: 0 }, { t: ZAP_AT, at: 2.3, rate: 0 }, { t: 4.12, at: 0.9, rate: 0 }, { t: BACK_OUT_AT, at: 1.0, rate: 0 },
  { t: 5.05, at: 0.42, rate: 0 }, { t: 11.7, at: 0.42, rate: 0 }, { t: 12.45, at: 0.3, rate: 0 }, { t: 12.95, at: 2.35, rate: 0 }, { t: SNAP_AT, at: 2.4, rate: 0 },
  { t: 13.34, at: GRIP_JAW - 0.12, rate: 0 }, { t: LOOP_S, at: GRIP_JAW, rate: 0 },
];

/** The sting tingling through him: 1 while he's zapped. */
export const zapped = (t: number): number => window01(t, ZAP_AT, BACK_OUT_AT + 0.1, 0.05);
/** His lips swollen: up with an overshoot after the sting, down as he dreams of the next meal. */
export function puffyAt(t: number): number {
  if (t < 4.62) return 0;
  const s = t - 4.62;
  const grow = 1 - Math.exp(-5 * s) * Math.cos(9 * s);
  return grow * (1 - ramp(t, 11.3, 12.35)) * (1 + 0.045 * Math.sin(TAU * 1.6 * s));
}
/** Sulking: his brow low. */
export const sulk = (t: number): number => window01(t, 5.15, 11.0, 0.3);
/** Sly: the brow while he grins at the hidden clownfish. */
export const sly = (t: number): number => window01(t, 2.85, CHARGE_AT + 0.05, 0.2);

export function fangEyes(t: number): 'squeeze' | 'happy' | null {
  if (t >= ZAP_AT && t < 4.95) return 'squeeze';
  return t >= DREAM.from + 0.25 && t < DREAM.to - 0.1 ? 'happy' : null;
}

export function fangAt(t: number): FangLook {
  const z = zapped(t);
  const jaw = Math.max(0.05, curveAt(JAW, t).at + 0.035 * Math.sin(TAU * 6 * t) * (t < 1.7 ? 1 : 0) + 0.16 * z * Math.sin(TAU * 13 * t));
  const base: FangLook = {
    x: 0, y: 0, length: FANG_LEN, tilt: curveAt(TILT, t).at + 0.02 * z * Math.sin(TAU * 11 * t), jaw, eyes: fangEyes(t),
    squash: 1 + 0.05 * z * Math.sin(TAU * 14 * t), stretch: 1 - 0.03 * z,
    beat: (TAU * 20 * t) / LOOP_S, effort: 0.25 + 0.5 * pulse(t, CHARGE_AT - 0.1, 0.5) + 0.4 * pulse(t, BACK_OUT_AT, 0.5),
  };
  const tip = lipTips(base).upper;
  const nose = {
    x: curveAt(NOSE_X, t).at + 7 * z * Math.sin(TAU * 14 * t),
    y: curveAt(NOSE_Y, t).at + 5 * idle(t, 4) + 5 * z * Math.cos(TAU * 12 * t),
  };
  return { ...base, x: nose.x - tip.x, y: nose.y - tip.y };
}

// ---------------------------------------------------------------- the clownfish

export const CLOWN_LEN = 640;
const HOME_LEN = 370;
/** Its middle is this far out of his lips while he holds it: the jaws close on the stalk of its tail. */
export const HELD_X = 0.32 * CLOWN_LEN;

export type ClownPart = 'gripped' | 'free' | 'nested' | 'hidden';
export interface Clown {
  readonly part: ClownPart;
  readonly at: Pt;
  readonly length: number;
  readonly tilt: number;
  readonly eyes: 'happy' | null;
  readonly beat: number;
  readonly effort: number;
}

/** World px, from the pop to its anemone. */
const DIVE_X: readonly Key[] = [{ t: FREE_AT, at: 645, rate: 700 }, { t: 2.12, at: 735 }, { t: 2.36, at: 810 }, { t: HIDDEN_AT, at: ANEMONE.x, rate: -100 }];
const DIVE_Y: readonly Key[] = [{ t: FREE_AT, at: 770, rate: -500 }, { t: 2.12, at: 715, rate: 100 }, { t: 2.36, at: 960 }, { t: HIDDEN_AT, at: ANEMONE.y - 150, rate: 900 }];
const DIVE_TILT: readonly Key[] = [{ t: FREE_AT, at: 0.1 }, { t: 2.08, at: 0.05, rate: -3 }, { t: 2.36, at: -1.3, rate: -1 }, { t: HIDDEN_AT, at: -1.45, rate: 0 }];
/** World px, from its sofa back up to his teeth. */
const STROLL_X: readonly Key[] = [{ t: STROLL_AT, at: ANEMONE.x + 5, rate: 0 }, { t: 12.35, at: 775 }, { t: 12.9, at: 700, rate: -60 }, { t: LOOP_S, at: 700, rate: 0 }];
const STROLL_Y: readonly Key[] = [{ t: STROLL_AT, at: ANEMONE.y - 300, rate: 0 }, { t: 12.35, at: 1085 }, { t: 12.9, at: 795, rate: -120 }, { t: LOOP_S, at: 780, rate: 0 }];
const STROLL_TILT: readonly Key[] = [{ t: STROLL_AT, at: 0.2, rate: 0 }, { t: 12.3, at: 0.75, rate: 0 }, { t: 12.9, at: 0.08, rate: 0 }, { t: LOOP_S, at: 0, rate: 0 }];

/** How it is held: swinging about his lips, harder as it fights free. Returns its middle on screen and its tilt. */
function held(t: number, out: number): { readonly at: Pt; readonly tilt: number } {
  const fight = 0.05 + 0.13 * ramp(t, 1.0, 1.4) * (1 - ramp(t, 13, LOOP_S));
  const tilt = fight * Math.sin((TAU * 40 * t) / LOOP_S) * (t < FREE_AT ? 1 : ramp(t, 13.3, LOOP_S));
  const r = HELD_X + out;
  return { at: inMouth(mouthFrame(fangAt(t)), { x: r * Math.cos(tilt), y: -r * Math.sin(tilt) + 4 }), tilt };
}

const swim = (t: number, effort: number): { readonly beat: number; readonly effort: number } => ({ beat: (TAU * 40 * t) / LOOP_S, effort });

function divingAt(t: number): Clown {
  const from = held(FREE_AT, 40);
  const start = { x: DIVE_X[0]!.at, y: DIVE_Y[0]!.at };
  const ease = 1 - ramp(t, FREE_AT, 2.2);
  return {
    part: t > 2.5 ? 'nested' : 'free',
    at: { x: curveAt(DIVE_X, t).at + (from.at.x - start.x) * ease, y: curveAt(DIVE_Y, t).at + (from.at.y - start.y) * ease - camAt(t) },
    length: lerp(CLOWN_LEN, HOME_LEN, ramp(t, 1.92, HIDDEN_AT)), tilt: lerp(curveAt(DIVE_TILT, t).at, from.tilt, ease), eyes: null, ...swim(t, 0.9),
  };
}

/** How far up onto its sofa it is: 0 down among the tentacles .. 1 lying on them. */
export const loungeAt = (t: number): number => ramp(t, LOUNGE_AT, LOUNGE_AT + 0.45) * (1 - ramp(t, STROLL_AT, STROLL_AT + 0.35));
/** Tickling: rubbing to and fro along the tentacles. */
export const tickleAt = (t: number): number => window01(t, 8.5, 11.3, 0.3);

function loungingAt(t: number): Clown {
  const up = ramp(t, LOUNGE_AT, LOUNGE_AT + 0.45);
  const settle = 14 * Math.exp(-3 * (t - LOUNGE_AT - 0.4)) * Math.sin(12 * (t - LOUNGE_AT - 0.4)) * (t > LOUNGE_AT + 0.4 ? 1 : 0);
  const leave = 1 - ramp(t, 11.5, STROLL_AT);
  const rub = tickleAt(t) * Math.sin(TAU * 1.5 * (t - 8.5));
  return {
    part: 'nested',
    at: { x: ANEMONE.x + 5 + 34 * rub, y: ANEMONE.y - 130 - 170 * up + settle + 5 * Math.sin(TAU * 0.6 * t) * leave - camAt(t) },
    length: HOME_LEN, tilt: lerp(-0.3, 0.2, up) + 0.07 * tickleAt(t) * Math.cos(TAU * 1.5 * (t - 8.5)),
    eyes: (t > 8.3 && t < 9.7) || (t > 10.1 && t < 11.6) ? 'happy' : null, ...swim(t, 0.35),
  };
}

function strollingAt(t: number): Clown {
  const grip = held(t, 0);
  const u = ramp(t, AT_LIPS, 13.36);
  const path = { x: curveAt(STROLL_X, t).at, y: curveAt(STROLL_Y, t).at - camAt(t) + 9 * Math.sin(TAU * 1.8 * (t - STROLL_AT)) };
  return {
    part: t >= AT_LIPS ? 'gripped' : t < 12.05 ? 'nested' : 'free',
    at: { x: lerp(path.x, grip.at.x, u), y: lerp(path.y, grip.at.y, u) },
    length: lerp(HOME_LEN, CLOWN_LEN, ramp(t, STROLL_AT + 0.15, 12.85)), tilt: lerp(curveAt(STROLL_TILT, t).at, grip.tilt, u),
    eyes: t > 12.45 && t < SNAP_AT + 0.08 ? 'happy' : null, ...swim(t, lerp(0.6, 0.3, u)),
  };
}

export function clownAt(t: number): Clown {
  if (t < FREE_AT) {
    const h = held(t, 40 * ramp(t, POP_AT, FREE_AT) ** 1.5);
    return { part: 'gripped', at: h.at, length: CLOWN_LEN, tilt: h.tilt, eyes: null, ...swim(t, 0.3) };
  }
  if (t < HIDDEN_AT) return divingAt(t);
  if (t < LOUNGE_AT) return { part: 'hidden', at: { x: ANEMONE.x, y: ANEMONE.y - 150 - camAt(t) }, length: HOME_LEN, tilt: 0, eyes: null, ...swim(t, 0) };
  return t < STROLL_AT ? loungingAt(t) : strollingAt(t);
}

/** Its face over the tentacles: `up` 0 hidden .. 0.92 just the eyes .. 1.4 gloating, blink and glance. */
export function peekAt(t: number): { readonly up: number; readonly blink: number; readonly look: number } {
  const up = 0.92 * ramp(t, 2.9, 3.12) * (1 - ramp(t, 3.84, 3.94)) + 1.4 * ramp(t, 5.1, 5.35) * (1 - ramp(t, 7.5, 7.72));
  const blink = Math.max(pulse(t, 3.3, 0.16), pulse(t, 5.75, 0.16), pulse(t, 6.95, 0.16));
  const look = -1 + 0.9 * window01(t, 6.2, 6.7, 0.12);
  return { up, blink, look };
}

// ---------------------------------------------------------------- the anemone, the dream, the jolts

export function moodAt(t: number): AnemoneMood {
  const dip = window01(t, 2.6, 3.0, 0.18);
  return {
    t, loopS: LOOP_S,
    shove: dip > 0 ? { x: 0, amount: 0.6 * dip } : { x: 590 - ANEMONE.x, amount: window01(t, 3.94, 5.0, 0.14) },
    press: { x: 5, amount: loungeAt(t) }, giggle: tickleAt(t),
  };
}

/** The dream bubble: 0 none .. 1 up, with a little overshoot as it pops in. */
export function dreamAt(t: number): number {
  if (t < DREAM.from || t >= DREAM.to) return 0;
  const s = t - DREAM.from;
  return clamp01(s / 0.2) * (1 + 0.1 * pulse(t, DREAM.from + 0.1, 0.25)) * (1 - ramp(t, DREAM.to - 0.18, DREAM.to));
}

/** Camera shake, px: the grip landing on frame 1, the pop, the zap. */
export function shake(t: number): Pt {
  const jolts = [{ at: 0, amp: 9 }, { at: FREE_AT, amp: 7 }, { at: ZAP_AT, amp: 20 }];
  return jolts.reduce<Pt>((sum, j) => {
    const s = t - j.at;
    if (s < 0 || s > 0.35) return sum;
    const amp = j.amp * (1 - s / 0.35) ** 2;
    return { x: sum.x + amp * Math.sin(s * 120), y: sum.y + amp * 0.7 * Math.sin(s * 150) };
  }, { x: 0, y: 0 });
}
