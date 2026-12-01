import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { pathAt } from '../gulphen/path';
import { BITE_AT, FREEZE_AT, GULP_AT, HEAVES, KICK_AT, LOOP_S, RAT_K, REAR_AT, seam, SLURP_AT, SLURP_FROM, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "+12", "Bigger!", captions, the comment badge, fur puffing off at each heave, and the sound cues. */

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The rat's "!", from the moment it freezes, up over the seam. */
export const alarmAt = (t: number): number => pop(seam(t) - (SPOT_AT - LOOP_S), LOOP_S - SPOT_AT + 0.85);

export interface FloatText {
  readonly rise: number;
  readonly alpha: number;
}

function float(since: number, life: number): FloatText | null {
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}

/** A bandicoot rat scores 12 in the game (logic/chapters/junglePrey.ts). */
export const SCORE_TEXT = '+12';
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
  { text: 'that’s a whole GIANT rat', y: 382, size: 96, from: 0.2, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 8 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

/** Comment test A: Dewy's badge and its question, over the next meal's beat, gone well before the loop. */
export const BADGE = { text: 'what should it swallow next?', lines: ['what should it', 'swallow next?'], from: 9.6, to: 11, y: 350, size: 76, r: 76 } as const;
export const badgeAt = (t: number): number => {
  const since = t - BADGE.from;
  if (since < 0 || t > BADGE.to) return 0;
  const grow = since < 0.12 ? (since / 0.12) * 1.15 : 1 + 0.15 * Math.max(0, 1 - (since - 0.12) / 0.1);
  return grow * (1 - ramp(t, BADGE.to - 0.18, BADGE.to));
};

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- fur

export interface Tuft {
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly size: number;
  readonly alpha: number;
}

/** Tufts of coarse hair puffing out at a burst, from `a` along the rat. */
const BURSTS = [...HEAVES.map((h, i) => ({ t: h + 0.06, a: (360 + i * 110) * RAT_K, n: 4 })), { t: GULP_AT, a: 700 * RAT_K, n: 6 }] as const;

function burstTuft(b: (typeof BURSTS)[number], i: number, t: number): Tuft | null {
  const s = t - b.t;
  if (s < 0 || s > 1.3) return null;
  const k = i * 2.399 + b.t * 7;
  const vx = Math.cos(k) * (240 + (i % 3) * 90) - 70;
  const vy = Math.sin(k) * 140 + (i % 2 ? -220 : 220);
  const drag = (1 - Math.exp(-3 * s)) / 3;
  const p = pathAt(b.a);
  const off = i % 2 ? -1 : 1;
  return {
    x: p.x + vx * drag + 20 * Math.sin(3 * s + k),
    y: p.y + off * 190 + vy * drag + 110 * s * s,
    rot: k + s * (2 + (i % 3)) * off,
    size: 0.7 + (i % 3) * 0.15,
    alpha: 1 - ramp(s, 0.85, 1.3),
  };
}

export function tuftsAt(t: number): readonly Tuft[] {
  return BURSTS.flatMap((b) => Array.from({ length: b.n }, (_, i) => burstTuft(b, i, t))).filter((f): f is Tuft => f !== null);
}

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** A rat squeaks: the game's squeak, a little low for a big one. */
const squeak = (t: number, pitch: number, gain: number, pan = -0.2): SoundCue => ({ id: 'squeak', t, pitch, gain, pan });

export const SOUNDS: readonly SoundCue[] = [
  squeak(0.05, 0.95, 0.85, -0.25),
  { id: 'bump', t: BITE_AT, pitch: 0.6, gain: 0.95, pan: 0 },
  squeak(1.15, 0.88, 0.6),
  { id: 'steps', t: 1.3, pitch: 1.3, gain: 0.35, pan: -0.3 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'squeeze', t: h, pitch: 0.75, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.55, gain: 0.8, pan: 0 },
  ]),
  squeak(3.05, 1.02, 0.5),
  { id: 'plop', t: KICK_AT, pitch: 1, gain: 0.5, pan: -0.1 },
  { id: 'nip', t: SLURP_FROM, pitch: 0.7, gain: 0.5, pan: -0.2 },
  { id: 'gulp', t: SLURP_AT, pitch: 0.85, gain: 0.85, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.16, pitch: 1.05, gain: 0.6, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.75, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.5, gain: 0.85, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  { id: 'steps', t: 7, pitch: 0.8, gain: 0.45, pan: 0.1 },
  { id: 'steps', t: 8.3, pitch: 1.5, gain: 0.35, pan: -0.4 },
  { id: 'steps', t: 8.9, pitch: 1.5, gain: 0.35, pan: -0.3 },
  { id: 'steps', t: 9.5, pitch: 1.5, gain: 0.35, pan: -0.2 },
  { id: 'growl', t: REAR_AT, pitch: 1, gain: 0.8, pan: 0.1 },
  { id: 'appear', t: SPOT_AT, pitch: 1.3, gain: 0.6, pan: -0.2 },
  squeak(FREEZE_AT + 0.08, 1.1, 0.6),
  { id: 'strike', t: STRIKE_AT, pitch: 1, gain: 1, pan: 0 },
];
