import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { pathAt } from '../gulphen/path';
import { BITE_AT, FREEZE_AT, GULP_AT, headU, HEAVES, HIP_A, KICK_AT, KICK_LEAD, LOOP_S, NEXT_AT, REAR_AT, seam, SLURP_AT, SLURP_FROM, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "+40", "Bigger!", captions, the sand the kicks throw, and the sound cues. */

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The rat's "!", from the moment it sits up, up over the seam. */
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

/** A kangaroo rat scores 40 in the game (logic/chapters/dunesPrey.ts). */
export const SCORE_TEXT = '+40';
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
  { text: 'that’s a whole kangaroo rat', y: 382, size: 92, from: 0.2, to: 1.6 },
  { text: 'sand in my FACE?!', y: 382, size: 112, from: 1.62, to: 3.15 },
  { text: 'he did NOT skip leg day', y: 382, size: 100, from: 3.2, to: 4.8 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 8 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sand

export interface Grain {
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly size: number;
  readonly alpha: number;
}

/** A kick's burst before each heave (the last kick comes with the feet already at the lips, so it throws none): when it flies, and how many puffs. */
const BURSTS = HEAVES.map((h) => ({ t: h - KICK_LEAD + 0.12, n: 6 }));

/** Where the burst leaves from (the ground under the hind feet) and where it flies (the snake's face, behind the jaws' tips and up). */
function burstPuff(b: (typeof BURSTS)[number], i: number, t: number): Grain | null {
  const s = t - b.t;
  if (s < 0 || s > 0.62) return null;
  const from = pathAt(Math.min(HIP_A - 40, headU(b.t) + 120));
  const face = pathAt(headU(b.t) - 170);
  const k = i * 2.399 + b.t * 5;
  const spread = (i - (b.n - 1) / 2) / b.n;
  const target = { x: face.x + 60 * Math.cos(k), y: face.y - 190 + 240 * spread };
  const go = 1 - Math.exp(-5 * s);
  return {
    x: from.x + (target.x - from.x) * go * (0.75 + 0.1 * (i % 3)),
    y: from.y + 150 + (target.y - from.y - 150) * go - 140 * Math.sin(Math.PI * Math.min(1, s / 0.5)) * (0.6 + 0.2 * (i % 2)),
    rot: -0.4 + spread + s * 0.6,
    size: (0.95 + 0.15 * (i % 3)) * (1 + 0.8 * s),
    alpha: 1 - ramp(s, 0.22, 0.62),
  };
}

export function sandAt(t: number): readonly Grain[] {
  if (t > GULP_AT) return [];
  return BURSTS.flatMap((b) => Array.from({ length: b.n }, (_, i) => burstPuff(b, i, t))).filter((f): f is Grain => f !== null);
}

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** A kangaroo rat squeaks: the game's squeak, a touch high for a small round one. */
const squeak = (t: number, pitch: number, gain: number, pan = -0.2): SoundCue => ({ id: 'squeak', t, pitch, gain, pan });
/** A kick: a quick thump of the big feet and the sand's hiss flying. */
const kick = (t: number): SoundCue[] => [
  { id: 'bump', t, pitch: 1.5, gain: 0.7, pan: -0.25 },
  { id: 'steps', t: t + 0.03, pitch: 2, gain: 0.55, pan: 0.15 },
];
/** The rattle's buzz: the game's tick, run fast. */
const rattle = (t: number, n: number): SoundCue[] => Array.from({ length: n }, (_, i) => ({ id: 'tick' as SfxId, t: t + i * 0.045, pitch: 2.2 + 0.1 * (i % 2), gain: 0.32, pan: 0.3 }));

export const SOUNDS: readonly SoundCue[] = [
  squeak(0.05, 1.15, 0.85, -0.25),
  { id: 'bump', t: BITE_AT, pitch: 0.65, gain: 0.95, pan: 0 },
  squeak(1.2, 1.05, 0.6),
  ...HEAVES.flatMap((h): SoundCue[] => [
    ...kick(h - KICK_LEAD + 0.1),
    { id: 'squeeze', t: h, pitch: 0.8, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.6, gain: 0.8, pan: 0 },
  ]),
  squeak(3.05, 1.2, 0.5),
  ...kick(KICK_AT - 0.1),
  { id: 'nip', t: SLURP_FROM, pitch: 0.75, gain: 0.5, pan: -0.2 },
  { id: 'gulp', t: SLURP_AT, pitch: 0.9, gain: 0.85, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.16, pitch: 1.1, gain: 0.6, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.8, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.5, gain: 0.85, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  { id: 'steps', t: 7, pitch: 0.8, gain: 0.45, pan: 0.1 },
  ...[0, 1, 2, 3, 4].map((i): SoundCue => ({ id: 'plop', t: NEXT_AT + (i + 1) / 2.6, pitch: 1.6, gain: 0.32, pan: -0.4 + i * 0.05 })),
  ...rattle(REAR_AT + 0.05, 30),
  { id: 'appear', t: SPOT_AT, pitch: 1.3, gain: 0.6, pan: -0.2 },
  squeak(FREEZE_AT + 0.08, 1.25, 0.6),
  { id: 'strike', t: STRIKE_AT, pitch: 1, gain: 1, pan: 0 },
];
