import { clamp01, curveAt, lerp, ramp, window01, type Key } from '../short';
import { FANG_LEN, inMouth, lipTips, mouthFrame, texScale, type FangLook, type Pt } from '../fitsornot/fang';
import type { NextCard } from '../fitsornot/nextCard';
import { TEST_R, URCHIN_REACH, type UrchinLook } from './urchin';

/**
 * "Fits Or Not?" episode 2 (queue #190): Fang the viperfish and a sea urchin
 * (docs/series-fits-or-not.md). The first meal that doesn't fit: the game's
 * urchin is `spiky` (levels/species.ts: "A ball of spines. Never bite one.";
 * logic/deaths.ts calls a prick "Spiked!"). Silent, 12 s.
 *
 *   0     frame 1: the urchin already gripped in Fang's jaws, spines splayed round his lips; "fits or not?"; "FANG · MEAL 2/10"
 *   1.3   he bites down; 1.42 "Spiked!": a jolt, puffed cheeks, eyes squeezed, then watering
 *   2.15  he spits it out; it shoots off and drifts away, rolling, unharmed
 *   2.8   Fang pouts at it, a sulky brow; 3.0 "NOPE."
 *   6.2   "sea otters eat these… on purpose"
 *   10.35 the next meal is the viewers' pick: a clownfish or a rubber duck, "you pick"; at 12 the cut back to frame 1.
 */
export const LOOP_S = 12;

export const BITE_AT = 1.3;
export const SPIKED_AT = 1.42;
export const SPIT_AT = 2.15;
export const HUFF_AT = 3.7;
/** It's clear of his lips: from here it's drawn whole, over him. */
export const FREE_AT = SPIT_AT + 0.12;
export const CARD: NextCard = { mode: 'vote', from: 10.35, loopS: LOOP_S };

/** Where his upper lip's tip is on screen. */
const NOSE = { x: 440, y: 760 } as const;
/** His grip in frame 1: the jaws round the urchin's test. */
export const GRIP_JAW = 1.92;
const BITE_JAW = 1.68;
const SPIT_JAW = 2.55;
const POUT_JAW = 0.12;

const pulse = (t: number, at: number, len: number): number => (t > at && t < at + len ? Math.sin((Math.PI * (t - at)) / len) : 0);

export function fangJaw(t: number): number {
  if (t < SPIT_AT) {
    const tremble = 0.04 * Math.sin(2 * Math.PI * 5 * t) * (1 - ramp(t, BITE_AT, BITE_AT + 0.1));
    return lerp(GRIP_JAW, BITE_JAW, ramp(t, BITE_AT, BITE_AT + 0.1)) + tremble + 0.1 * pulse(t, SPIKED_AT, 0.25);
  }
  const open = ramp(t, SPIT_AT, SPIT_AT + 0.08);
  const shut = ramp(t, SPIT_AT + 0.35, SPIT_AT + 0.7);
  const huff = 0.35 * pulse(t, HUFF_AT, 0.35);
  return lerp(lerp(BITE_JAW, SPIT_JAW, open), POUT_JAW, shut) + huff;
}

export function fangEyes(t: number): 'squeeze' | 'happy' | null {
  if (t >= SPIKED_AT && t < SPIT_AT + 0.45) return 'squeeze';
  return null;
}

/** Watering eyes after the prick: 0 .. 1. */
export const tears = (t: number): number => window01(t, SPIKED_AT + 0.1, 4.2, 0.25);
/** The sulky brow while he pouts: 0 .. 1. */
export const sulk = (t: number): number => window01(t, SPIT_AT + 0.6, 10.2, 0.3);
/** Cheeks puffed out with the prick (a swelling just behind his jaws), 0 .. 1. */
export const puff = (t: number): number => window01(t, SPIKED_AT, SPIT_AT + 0.05, 0.08);

/** A floating game text's life. */
export function floatText(t: number, at: number, life: number): { readonly rise: number; readonly alpha: number } | null {
  const since = t - at;
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}
export const spikedText = (t: number): ReturnType<typeof floatText> => floatText(t, SPIKED_AT + 0.02, 1.25);

export function fangAt(t: number): FangLook {
  const recoil = pulse(t, SPIT_AT, 0.45);
  const jolt = pulse(t, SPIKED_AT, 0.22);
  const length = FANG_LEN;
  const k = length / 188;
  // Pouting, he dips his nose and turns it a little away from the urchin.
  const sulkTilt = -0.06 * sulk(t);
  const base: FangLook = {
    x: NOSE.x - 95 * k, y: NOSE.y, length, tilt: 0.06 * jolt + 0.08 * recoil + sulkTilt,
    jaw: fangJaw(t), eyes: fangEyes(t),
    belly: { size: 0.45 * puff(t), at: 0.24, width: 0.24 },
    squash: 1 + 0.06 * jolt, stretch: 1 - 0.04 * jolt,
    beat: 2 * Math.PI * 1.5 * t, effort: 0.25 + 0.4 * recoil,
  };
  const tip = lipTips(base).upper;
  const nose = { x: NOSE.x - 36 * recoil + 6 * Math.sin(2 * Math.PI * 25 * t) * jolt, y: NOSE.y + 5 * Math.sin((2 * Math.PI * t) / 3) };
  return { ...base, x: base.x + (nose.x - tip.x), y: base.y + (nose.y - tip.y) };
}

// ---------------------------------------------------------------- the urchin

/** The urchin's centre in his mouth's frame while he holds it (px at frame 1's scale): 45% of the test inside his lips. */
const HELD_X = 0.42 * TEST_R * (FANG_LEN / 188);

/** Where it drifts once spat out: screen px, from the moment it leaves his lips. */
const FLIGHT_X: readonly Key[] = [
  { t: FREE_AT, at: 0, rate: 1100 },
  { t: SPIT_AT + 0.5, at: 170 },
  { t: 4.2, at: 210 },
  { t: 8, at: 232 },
  { t: LOOP_S, at: 238, rate: 0 },
];
const FLIGHT_Y: readonly Key[] = [
  { t: FREE_AT, at: 0, rate: 60 },
  { t: SPIT_AT + 0.5, at: 40 },
  { t: 4.2, at: 96 },
  { t: 8, at: 120 },
  { t: LOOP_S, at: 125, rate: 0 },
];

/** Whether it's out of his mouth (drawn whole, over him) rather than in his jaws. */
export const urchinFree = (t: number): boolean => t >= FREE_AT;

export interface UrchinState {
  /** Held: centre in his mouth's frame, px. Free: centre on screen, px. */
  readonly at: Pt;
  /** Screen px per urchin unit. */
  readonly k: number;
  readonly look: UrchinLook;
}

/** Where the urchin's centre is: in his mouth's frame while held, on screen once it's out. `lipsMid` is where his lips were as he spat it. */
export function urchinAt(t: number, f: FangLook = fangAt(t)): UrchinState {
  const k = texScale(f);
  const sway = t < SPIT_AT ? 1 : 0.6;
  if (!urchinFree(t)) {
    const bite = ramp(t, BITE_AT, BITE_AT + 0.1) * (1 - ramp(t, SPIT_AT, SPIT_AT + 0.08));
    const out = ramp(t, SPIT_AT, SPIT_AT + 0.12) ** 1.5 * 120;
    return {
      at: { x: HELD_X * (k / (FANG_LEN / 188)) + out, y: 3 * Math.sin(2 * Math.PI * 3 * t) },
      k,
      look: { spin: 0.08 * Math.sin(2 * Math.PI * 0.75 * t), squash: 1 - 0.08 * bite, sway, t },
    };
  }
  const from = spitOrigin();
  const spin = 0.08 * Math.sin(2 * Math.PI * 0.75 * FREE_AT) - 2.4 * clamp01((t - FREE_AT) / 0.6) ** 0.7 - 0.25 * (t - FREE_AT);
  // Drifting away it gets a touch smaller (further off), and bobs in the current.
  const away = lerp(1, 0.62, ramp(t, SPIT_AT, 5.5));
  return {
    at: { x: from.x + curveAt(FLIGHT_X, t).at, y: from.y + curveAt(FLIGHT_Y, t).at + 8 * Math.sin(2 * Math.PI * 0.5 * t) },
    k: k * away,
    look: { spin, squash: 1, sway, t },
  };
}

/** Where it leaves his lips on screen (fixed: his lips' middle as he spits, plus the held offset and the push out). */
export function spitOrigin(): Pt {
  const f = fangAt(FREE_AT);
  return inMouth(mouthFrame(f), { x: HELD_X + 120, y: 0 });
}

/** How far its spines reach on screen, px. */
export const urchinReach = (s: UrchinState): number => URCHIN_REACH * s.k;

/** Camera shake, px: the grip landing on frame 1, the prick, the spit. */
export function shake(t: number): Pt {
  const jolts = [{ at: 0, amp: 10 }, { at: SPIKED_AT, amp: 18 }, { at: SPIT_AT, amp: 9 }];
  let x = 0;
  let y = 0;
  for (const j of jolts) {
    const s = t - j.at;
    if (s < 0 || s > 0.3) continue;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    x += amp * Math.sin(s * 120);
    y += amp * 0.7 * Math.cos(s * 150);
  }
  return { x, y };
}
