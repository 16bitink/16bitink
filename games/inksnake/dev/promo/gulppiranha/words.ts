import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { pathAt, PERIOD } from '../gulphen/path';
import { BITE_AT, CHOMP_AT, GULP_AT, HEAVES, LOOP_S, RISE_AT, seam, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, TURN_AT, TWIST_AT } from './story';

/** The short's "!", "CHOMP", "+10", "Bigger!", captions, the water flying off, the splash, and its sound cues. */

/** Pops up: 0 hidden .. 1, overshooting, gone after `hold` s. */
function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The piranha's "!", from the moment it senses the snake, up over the seam. */
export const alarmAt = (t: number): number => pop(seam(t) - (SPOT_AT - LOOP_S), LOOP_S - SPOT_AT + 0.85);
/** "CHOMP", as its jaws snap shut on the lip. */
export const chompAt = (t: number): number => pop(t - CHOMP_AT, 0.5);

export interface FloatText {
  readonly rise: number;
  readonly alpha: number;
}

function float(since: number, life: number): FloatText | null {
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}

/** A red-bellied piranha scores 10 in the game (logic/chapters/floodedPrey.ts). */
export const SCORE_TEXT = '+10';
export const scoreAt = (t: number): FloatText | null => float(t - GULP_AT - 0.05, 1.1);
export const biggerAt = (t: number): FloatText | null => float(t - SPURT, 0.9);

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

export const CAPTIONS: readonly Caption[] = [
  { text: 'that’s a whole piranha', y: 382, size: 112, from: 0.2, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 8 },
  { text: 'he had teeth though', y: 382, size: 116, from: 8.9, to: 11.2 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

/** Where the credit sits: inside the clear area, in every frame. */
export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- water

export interface Drop {
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly size: number;
  readonly alpha: number;
}

/** Water flung off at a burst, from `a` along the fish's path; the strike's burst runs on over the seam. */
const BURSTS = [
  { t: BITE_AT, a: 330, n: 6 }, { t: HEAVES[0] + 0.08, a: 430, n: 5 }, { t: HEAVES[1] + 0.08, a: 520, n: 5 },
  { t: CHOMP_AT, a: 660, n: 6 }, { t: GULP_AT, a: 860, n: 6 }, { t: STRIKE_AT, a: 300, n: 9 },
] as const;
const DROP_LIFE = 0.9;

function burstDrop(b: (typeof BURSTS)[number], i: number, s: number, shift: number): Drop | null {
  if (s < 0 || s > DROP_LIFE) return null;
  const k = i * 2.399 + b.t * 7;
  const vx = Math.cos(k) * (240 + (i % 3) * 110) - 60;
  const off = i % 2 ? -1 : 1;
  const vy = off > 0 ? 60 + 60 * Math.sin(k) : -480 - 140 * Math.sin(k);
  const p = pathAt(b.a + shift);
  return {
    x: p.x + vx * s,
    y: p.y + (off > 0 ? 130 : -180) + vy * s + 900 * s * s,
    rot: Math.atan2(vy + 1800 * s, vx),
    size: 0.7 + (i % 3) * 0.25,
    alpha: 1 - ramp(s, 0.55, DROP_LIFE),
  };
}

export function dropsAt(t: number): readonly Drop[] {
  return BURSTS.flatMap((b) => Array.from({ length: b.n }, (_, i) => {
    if (b.t !== STRIKE_AT) return burstDrop(b, i, t - b.t, 0);
    const u = seam(t) - (STRIKE_AT - LOOP_S);
    return burstDrop(b, i, u, t > LOOP_S / 2 ? PERIOD : 0);
  })).filter((d): d is Drop => d !== null);
}

/** The splash round the fish where it's torn from the water, 0 .. 1: biggest at the strike, over the seam into frame 1. */
export function splashAt(t: number): number {
  const hit = (since: number, amp: number, life: number): number => (since >= 0 && since < life ? amp * (1 - since / life) ** 1.5 * Math.min(1, since / 0.06) : 0);
  const strike = hit(seam(t) - (STRIKE_AT - LOOP_S), 1, 1.4);
  return Math.max(strike, hit(t - BITE_AT, 0.7, 0.8), ...HEAVES.map((h) => hit(t - h, 0.45, 0.6)), hit(t - RISE_AT, 0.5, 0.6));
}

/** Short ink strokes springing off the snake's lip at the bite, 0 none .. 1 new, with how far they've sprung. */
export function knockAt(t: number): { readonly out: number; readonly alpha: number } | null {
  const s = (t - CHOMP_AT) / 0.35;
  return s >= 0 && s < 1 ? { out: 1 - (1 - s) ** 3, alpha: 1 - ramp(s, 0.5, 1) } : null;
}

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

export const SOUNDS: readonly SoundCue[] = [
  cue('dive', 0.02, 1.1, 0.7, -0.1),
  cue('plop', 0.12, 0.8, 0.6, 0.2),
  cue('bump', BITE_AT, 0.6, 0.8),
  cue('plop', BITE_AT + 0.02, 1.2, 0.6, -0.2),
  cue('flap', 1.05, 1.4, 0.35, -0.2),
  cue('flap', 1.4, 1.5, 0.3, -0.2),
  ...HEAVES.map((h) => cue('squeeze', h, 0.7, 0.85)),
  cue('gulp', HEAVES[1] + 0.12, 0.55, 0.7),
  cue('plop', HEAVES[0] + 0.1, 1.3, 0.4, -0.2),
  cue('gulp', HEAVES[2] + 0.12, 0.5, 0.8),
  cue('flap', TWIST_AT, 1.6, 0.4, -0.15),
  cue('nip', CHOMP_AT, 0.55, 1.2, -0.1),
  cue('bump', CHOMP_AT, 1.6, 0.9, -0.1),
  cue('click', CHOMP_AT + 0.01, 0.7, 0.8, -0.1),
  cue('hurt', CHOMP_AT + 0.06, 1.25, 0.55),
  cue('gulp', SLURP_AT, 0.7, 0.85),
  cue('swallow', GULP_AT, 0.72, 1),
  cue('bump', GULP_AT, 0.45, 0.85),
  cue('grown', SPURT, 1, 0.8),
  cue('plop', 7, 0.8, 0.35, 0.1),
  ...[8.6, 9.1, 9.6].map((t) => cue('plop', t, 1.5, 0.25, -0.3)),
  cue('appear', TURN_AT + 0.15, 0.8, 0.5, -0.2),
  cue('plop', RISE_AT + 0.05, 1.1, 0.5, -0.2),
  cue('appear', SPOT_AT, 1.3, 0.6, -0.2),
  cue('strike', STRIKE_AT, 0.9, 1),
  cue('dive', STRIKE_AT + 0.15, 1, 0.6, -0.1),
];
