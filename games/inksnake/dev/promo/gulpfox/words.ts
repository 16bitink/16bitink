import type { SfxId } from '../../../src/audio/recipes';
import { ramp, window01 } from '../short';
import { BITE_AT, CROUCH_AT, FREEZE_AT, GULP_AT, HEAVES, KICK_AT, KICK_LEAD, LEAP_AT, LOOP_S, NEXT_AT, REAR_AT, seam, SLURP_AT, SLURP_FROM, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The short's "!", "Bigger!", captions and the sound cues. */

function pop(since: number, hold: number): number {
  if (since < 0 || since > hold) return 0;
  const grow = since < 0.1 ? (since / 0.1) * 1.3 : 1 + 0.3 * Math.max(0, 1 - (since - 0.1) / 0.08);
  return grow * (1 - ramp(since, hold - 0.15, hold));
}

/** The fox's "!", from the moment it looks up from its pounce, up over the seam. */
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

export const biggerAt = (t: number): FloatText | null => float(t - SPURT, 0.9);

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  readonly from: number;
  readonly to: number;
}

/**
 * The captions; a "\n" breaks a line. "fits or not?" is up from frame 1
 * (it spans the loop point) to about 1.3 s, high in the safe area and clear
 * of the jaws (the comment test, variant B); "how did THAT fit" lands on
 * the gulp; the fact rides the next fox's pounce. Red foxes aimed roughly
 * north-east caught their prey in 73% of mousing jumps, against about 18%
 * in other directions (Červený et al. 2011, Biology Letters 7: 355–357).
 */
export const FITS_OR_NOT: Caption = { text: 'fits or not?', y: 372, size: 120, from: -0.35, to: 1.3 };

export const CAPTIONS: readonly Caption[] = [
  FITS_OR_NOT,
  { text: 'that’s a WHOLE fox', y: 360, size: 108, from: 1.45, to: 3.05 },
  { text: 'saving the FLUFF\nfor last', y: 360, size: 100, from: 3.15, to: 4.8 },
  { text: 'how did THAT fit', y: 380, size: 128, from: GULP_AT + 0.15, to: 7.75 },
  { text: 'foxes pounce best\nfacing NORTH-EAST', y: 352, size: 92, from: 7.9, to: 11.3 },
];
const CAPTION_FADE = 0.12;

/** A caption's alpha at t, its window wrapping over the loop point. */
export function captionAlpha(c: Caption, t: number): number {
  const u = c.from < 0 ? seam(t) : t;
  return window01(u, c.from, c.to, CAPTION_FADE);
}

/** Where each line of a caption sits: the first at y, the rest below it. */
export const captionLines = (c: Caption): readonly { readonly text: string; readonly y: number }[] =>
  c.text.split('\n').map((text, i) => ({ text, y: c.y + i * c.size * 1.05 }));

export const CREDIT_TEXT = { text: 'InkSnake · 16bit.ink', y: 1240, size: 46, alpha: 1 } as const;

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** A fox's yelp: the game's yowl, pitched up and short. */
const yelp = (t: number, pitch: number, gain: number, pan = -0.2): SoundCue => ({ id: 'yowl', t, pitch, gain, pan });
/** Scrabbling for grip: the paws' quick steps in the dry grass. */
const scrabble = (t: number): SoundCue[] => [
  { id: 'steps', t, pitch: 1.6, gain: 0.6, pan: -0.25 },
  { id: 'steps', t: t + 0.12, pitch: 1.8, gain: 0.45, pan: -0.15 },
];

export const SOUNDS: readonly SoundCue[] = [
  yelp(0.05, 1.5, 0.55, -0.25),
  { id: 'bump', t: BITE_AT, pitch: 0.6, gain: 0.95, pan: 0 },
  { id: 'growl', t: 1.15, pitch: 1.4, gain: 0.5, pan: -0.2 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    ...scrabble(h - KICK_LEAD + 0.08),
    { id: 'squeeze', t: h, pitch: 0.7, gain: 0.85, pan: 0 },
    { id: 'gulp', t: h + 0.08, pitch: 0.55, gain: 0.8, pan: 0 },
  ]),
  yelp(3.0, 1.65, 0.4),
  ...scrabble(KICK_AT - 0.12),
  { id: 'nip', t: SLURP_FROM, pitch: 0.7, gain: 0.5, pan: -0.2 },
  { id: 'gulp', t: SLURP_AT, pitch: 0.85, gain: 0.85, pan: 0 },
  { id: 'gulp', t: SLURP_AT + 0.16, pitch: 1.05, gain: 0.6, pan: 0 },
  { id: 'swallow', t: GULP_AT, pitch: 0.75, gain: 1, pan: 0 },
  { id: 'bump', t: GULP_AT, pitch: 0.5, gain: 0.85, pan: 0 },
  { id: 'grown', t: SPURT, pitch: 1, gain: 0.8, pan: 0 },
  { id: 'steps', t: 7, pitch: 0.7, gain: 0.45, pan: 0.1 },
  ...[0, 1, 2].map((i): SoundCue => ({ id: 'steps', t: NEXT_AT + 0.15 + i * 0.3, pitch: 1.3, gain: 0.3, pan: -0.4 + i * 0.05 })),
  { id: 'growl', t: CROUCH_AT, pitch: 1.6, gain: 0.3, pan: -0.25 },
  { id: 'pounce', t: LEAP_AT, pitch: 1.1, gain: 0.75, pan: -0.2 },
  { id: 'steps', t: FREEZE_AT, pitch: 1.1, gain: 0.6, pan: -0.1 },
  { id: 'squeeze', t: REAR_AT + 0.05, pitch: 1.2, gain: 0.35, pan: 0.2 },
  { id: 'appear', t: SPOT_AT, pitch: 1.3, gain: 0.6, pan: -0.2 },
  { id: 'strike', t: STRIKE_AT, pitch: 0.9, gain: 1, pan: 0 },
];
