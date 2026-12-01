import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, GRIP_AT, GULP_AT, HEAVES, KICK_AT, LOOK_UP_AT, LOOP_S, POPS, seam, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "+30", "Bigger!", captions and its sound cues. */

/** Pops up: 0 hidden .. 1, overshooting, gone after `hold` s. */
function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The tokay's "!", from the moment it spots the snake, up over the seam. */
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

/** A tokay scores 30 in the game (logic/chapters/rainforestPrey.ts). */
export const SCORE_TEXT = '+30';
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
  { text: 'that’s a whole gecko', y: 382, size: 116, from: 0.2, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: 8 },
  { text: 'it held ON though', y: 382, size: 116, from: 8.9, to: 11.2 },
];
const CAPTION_FADE = 0.12;

export const captionAlpha = (c: Caption, t: number): number => window01(t, c.from, c.to, CAPTION_FADE);

/** Where the credit sits: inside the clear area, in every frame. */
export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });
const peep = (t: number, pitch: number, gain: number): SoundCue => cue('squeak', t, pitch, gain, -0.2);
/** A sticky toe peeling off the bark: a little wet "pop", pitched up toe by toe. */
const toePop = (t: number, i: number, gain: number, pan: number): readonly SoundCue[] => [cue('plop', t, 1.55 + i * 0.12, gain, pan), cue('click', t, 0.7 + i * 0.05, gain * 0.5, pan)];
const popRun = (times: readonly number[], gain: number, pan: number): readonly SoundCue[] => times.flatMap((t, i) => toePop(t, i, gain, pan));

export const SOUNDS: readonly SoundCue[] = [
  peep(0.04, 0.45, 0.8),
  cue('bump', BITE_AT, 0.7, 0.8),
  cue('nip', BITE_AT + 0.01, 0.5, 0.6),
  cue('squeeze', 0.95, 0.85, 0.7),
  peep(1.2, 0.42, 0.45),
  ...popRun(POPS.foreNear, 0.85, -0.1),
  ...popRun(POPS.foreFar, 0.4, 0.1),
  ...HEAVES.map((h) => cue('squeeze', h, 0.75, 0.85)),
  cue('gulp', HEAVES[0] + 0.12, 0.6, 0.7),
  ...popRun(POPS.hindNear, 0.85, -0.15),
  ...popRun(POPS.hindFar, 0.4, 0.05),
  cue('gulp', HEAVES[1] + 0.12, 0.55, 0.75),
  cue('gulp', HEAVES[2] + 0.14, 0.5, 0.8),
  peep(3.3, 0.5, 0.35),
  cue('flap', KICK_AT, 1.6, 0.35, -0.1),
  cue('gulp', SLURP_AT, 0.8, 0.85),
  cue('swallow', GULP_AT, 0.8, 1),
  cue('bump', GULP_AT, 0.5, 0.8),
  cue('grown', SPURT, 1, 0.8),
  cue('steps', 7, 0.8, 0.45, 0.1),
  ...[8.7, 9.0, 9.3, 9.6, 9.9].map((t) => cue('steps', t, 1.4, 0.28, -0.25)),
  cue('click', GRIP_AT + 0.05, 0.6, 0.45, -0.2),
  cue('appear', LOOK_UP_AT, 1, 0.45, -0.2),
  cue('appear', SPOT_AT, 1.3, 0.6, -0.2),
  peep(SPOT_AT + 0.05, 0.5, 0.65),
  cue('strike', STRIKE_AT, 0.9, 1),
];
