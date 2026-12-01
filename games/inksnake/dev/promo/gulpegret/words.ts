import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, GULP_AT, HEAVES, LOOP_S, PUFF_AT, SCISSORS_AT, seam, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "+25", "Bigger!", captions, the tuft of down, and its sound cues. */

/** Pops up: 0 hidden .. 1, overshooting, gone after `hold` s. */
function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The egret's "!", from the moment it spots the snake, up over the seam. */
export const alarmAt = (t: number): number => pop(seam(t) - (SPOT_AT - LOOP_S), LOOP_S - SPOT_AT + 0.28);

export interface FloatText {
  readonly rise: number;
  readonly alpha: number;
}

function float(since: number, life: number): FloatText | null {
  if (since < 0 || since >= life) return null;
  const s = since / life;
  return { rise: 1 - (1 - s) ** 2, alpha: Math.min(1, since / 0.08) * (1 - ramp(s, 0.65, 1)) };
}

/** A great egret scores 25 in the game (logic/chapters/floodedPrey.ts). */
export const SCORE_TEXT = '+25';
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
  { text: 'that’s a whole bird', y: 382, size: 116, from: 0.3, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 8 },
  { text: 'he was mostly legs though', y: 382, size: 104, from: 8.9, to: 11.2 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

/** Where the credit sits: inside the clear area, in every frame, right of centre so the standing egret's feet never come under it. */
export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', x: 800, y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- the tuft of down

export interface Tuft {
  /** How far it has blown out ahead of the lips, and up (world units); its turn; how much shows. */
  readonly out: number;
  readonly rise: number;
  readonly spin: number;
  readonly alpha: number;
}

/** Caught at the lips after the gulp, quivering; then the snake puffs and it floats off. */
export function tuftAt(t: number): Tuft | null {
  const since = t - GULP_AT - 0.06;
  if (since < 0 || t > PUFF_AT + 0.8) return null;
  const s = Math.max(0, t - PUFF_AT);
  const blow = 1 - (1 - Math.min(1, s / 0.8)) ** 2;
  return {
    out: 170 * blow,
    rise: 150 * blow + 10 * Math.sin(9 * s),
    spin: 0.2 * Math.sin(14 * since) * (1 - blow) - 1.4 * blow,
    alpha: Math.min(1, since / 0.06) * (1 - ramp(s, 0.45, 0.8)),
  };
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
/** The egret's harsh croak: the game's crow call pitched down. */
const croak = (t: number, gain: number, pitch = 0.72): SoundCue => cue('caw', t, pitch, gain, -0.2);

export const SOUNDS: readonly SoundCue[] = [
  croak(0.04, 0.9),
  ...[0.1, 0.55, 1.0, 1.42].map((t, i) => cue('flap', t, 1 - i * 0.04, 0.6, -0.2)),
  cue('bump', BITE_AT, 0.6, 0.85),
  ...HEAVES.map((h) => cue('squeeze', h, 0.72, 0.85)),
  ...HEAVES.map((h) => cue('gulp', h + 0.1, 0.55, 0.7)),
  croak(2.35, 0.45, 0.66),
  ...[0, 0.21, 0.42].map((s, i) => cue('nip', SCISSORS_AT + 0.05 + s, 0.9 + i * 0.08, 0.7, -0.15)),
  cue('gulp', SLURP_AT, 0.85, 0.9),
  cue('gulp', SLURP_AT + 0.14, 1.05, 0.7),
  cue('swallow', GULP_AT, 0.75, 1),
  cue('bump', GULP_AT, 0.45, 0.85),
  cue('miss', PUFF_AT, 1.5, 0.5, 0.1),
  cue('grown', SPURT, 1, 0.8),
  cue('steps', 7, 0.8, 0.45, 0.1),
  cue('plop', 9.95, 1.3, 0.35, -0.3),
  cue('plop', 10.3, 1.4, 0.25, -0.3),
  cue('appear', 11, 1, 0.45, -0.2),
  cue('appear', SPOT_AT, 1.3, 0.6, -0.2),
  croak(SPOT_AT + 0.05, 0.75, 0.78),
  cue('strike', STRIKE_AT, 0.9, 1),
];
