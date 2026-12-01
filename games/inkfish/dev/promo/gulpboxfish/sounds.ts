import type { SoundCue } from '../gape/story';
import { BITE_AT, BONK_AT, GULP_AT, HEAVES, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The soundtrack's cues, from the game's own effects. A box is hard: its corners clonk on the teeth. */
export const SOUNDS: readonly SoundCue[] = [
  // The strike: water rushing in, the fins buzzing, the bite on something hard.
  { id: 'suck', t: 0.05, pitch: 0.6, gain: 0.8, pan: 0.1 },
  { id: 'rustle', t: 0.35, pitch: 1.4, gain: 0.3, pan: 0.3 },
  { id: 'eat', t: BITE_AT, pitch: 0.45, gain: 0.8, pan: 0.15 },
  { id: 'clang', t: BITE_AT, pitch: 0.55, gain: 0.3, pan: 0.15 },
  // The tussle: a heave at a time, the corners bonking on the lips, the fins buzzing.
  { id: 'rustle', t: 1.3, pitch: 1.3, gain: 0.4, pan: 0.3 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'suck', t: h, pitch: 0.5, gain: 0.6, pan: 0.1 },
    { id: 'lunge', t: h + 0.05, pitch: 0.45, gain: 0.45, pan: 0.1 },
  ]),
  ...BONK_AT.map((at, i): SoundCue => ({ id: 'clang', t: at, pitch: 0.7 + 0.08 * i, gain: 0.42, pan: 0.15 })),
  { id: 'rustle', t: 2.35, pitch: 1.4, gain: 0.35, pan: 0.3 },
  { id: 'rustle', t: 3.25, pitch: 1.5, gain: 0.35, pan: 0.3 },
  // The last slurp, the tail fan in last, and the gulp: a box landing in a belly.
  { id: 'suck', t: SLURP_AT - 0.1, pitch: 0.7, gain: 0.9, pan: 0.1 },
  { id: 'rustle', t: SLURP_AT + 0.1, pitch: 1.6, gain: 0.4, pan: 0.2 },
  { id: 'eatBig', t: GULP_AT, pitch: 0.55, gain: 1, pan: 0 },
  { id: 'drop', t: GULP_AT + 0.02, pitch: 0.45, gain: 0.45, pan: 0 },
  { id: 'clang', t: GULP_AT + 0.06, pitch: 0.5, gain: 0.25, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.38, pitch: 0.55, gain: 0.45, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.78, pitch: 0.55, gain: 0.35, pan: 0 },
  { id: 'grow', t: SPURT, pitch: 0.9, gain: 0.75, pan: 0 },
  // The next one buzzes out of the dark; the "!"; the strike.
  { id: 'rustle', t: 8.9, pitch: 1.3, gain: 0.3, pan: 0.4 },
  { id: 'rustle', t: 10.2, pitch: 1.4, gain: 0.3, pan: 0.35 },
  { id: 'suck', t: 10.7, pitch: 0.85, gain: 0.25, pan: 0.35 },
  { id: 'spotted', t: SPOT_AT, pitch: 0.85, gain: 0.55, pan: 0.3 },
  { id: 'lunge', t: STRIKE_AT, pitch: 0.6, gain: 0.9, pan: 0.1 },
  { id: 'dash', t: STRIKE_AT + 0.1, pitch: 0.8, gain: 0.45, pan: 0.1 },
];
