import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, FREEZE_AT, GULP_AT, HEAVES, KICK_AT, LOOP_S, NEXT_AT, REAR_AT, seam, SLURP_AT, SLURP_FROM, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "+16", "Bigger!", captions, the comment badge and the sound cues. */

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The bat's "!", from the moment it freezes, up over the seam. */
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

/** A bat scores 16 in the game (logic/chapters/rainforestPrey.ts). */
export const SCORE_TEXT = '+16';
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
  { text: 'that’s a whole bat', y: 382, size: 116, from: 0.2, to: 2.5 },
  { text: 'how did THAT fit', y: 382, size: 132, from: GULP_AT + 0.15, to: NEXT_AT },
  { text: 'it had WINGS though', y: 382, size: 108, from: NEXT_AT + 0.1, to: 9.5 },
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

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** A bat squeaks: the game's squeak, pitched up; wings beating: its flap. */
const squeak = (t: number, pitch: number, gain: number, pan = -0.2): SoundCue => ({ id: 'squeak', t, pitch, gain, pan });
const flap = (t: number, pitch: number, gain: number, pan = -0.2): SoundCue => ({ id: 'flap', t, pitch, gain, pan });

export const SOUNDS: readonly SoundCue[] = [
  squeak(0.05, 1.5, 0.75, -0.25),
  flap(0.1, 1.2, 0.7),
  { id: 'bump', t: BITE_AT, pitch: 0.75, gain: 0.9, pan: 0 },
  flap(0.95, 1.3, 0.6),
  squeak(1.2, 1.4, 0.55),
  flap(1.5, 1.25, 0.55),
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'squeeze', t: h, pitch: 0.85, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.7, gain: 0.8, pan: 0 },
  ]),
  squeak(3.1, 1.55, 0.45),
  flap(KICK_AT, 1.5, 0.45, -0.1),
  { id: 'nip', t: SLURP_FROM, pitch: 0.8, gain: 0.5, pan: -0.2 },
  { id: 'gulp', t: SLURP_AT, pitch: 1, gain: 0.85, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.18, pitch: 1.2, gain: 0.65, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.85, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.55, gain: 0.85, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  { id: 'steps', t: 7, pitch: 0.9, gain: 0.45, pan: 0.1 },
  flap(NEXT_AT + 0.3, 1.1, 0.45, -0.45),
  flap(8.9, 1.15, 0.5, -0.3),
  flap(9.5, 1.2, 0.55, -0.15),
  { id: 'strike', t: REAR_AT, pitch: 0.7, gain: 0.45, pan: 0.1 },
  { id: 'appear', t: SPOT_AT, pitch: 1.3, gain: 0.6, pan: -0.2 },
  squeak(FREEZE_AT + 0.08, 1.6, 0.6),
  flap(10.6, 1.3, 0.55, -0.1),
  flap(11.1, 1.3, 0.55, -0.1),
  { id: 'strike', t: STRIKE_AT, pitch: 1, gain: 1, pan: 0 },
];
