import type { SoundCue } from '../gape/story';
import { BEAK_BITE_AT, BITE_AT, GULP_AT, HEAVES, SAND_FROM, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT } from './story';

/** The soundtrack's cues, from the game's own effects. The beak crunches coral, and the viper's lip once. */
export const SOUNDS: readonly SoundCue[] = [
  // The strike: water rushing in, the bite.
  { id: 'suck', t: 0.05, pitch: 0.6, gain: 0.8, pan: 0.1 },
  { id: 'rustle', t: 0.35, pitch: 1.1, gain: 0.3, pan: 0.3 },
  { id: 'eat', t: BITE_AT, pitch: 0.45, gain: 0.85, pan: 0.15 },
  // The tussle: a heave at a time, the tail thrashing.
  { id: 'rustle', t: 1.3, pitch: 1.0, gain: 0.4, pan: 0.3 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'suck', t: h, pitch: 0.5, gain: 0.6, pan: 0.1 },
    { id: 'lunge', t: h + 0.05, pitch: 0.45, gain: 0.45, pan: 0.1 },
  ]),
  // The beak bites back: a crunch on the lip, the viper's yelp.
  { id: 'smash', t: BEAK_BITE_AT, pitch: 1.25, gain: 0.38, pan: 0.15 },
  { id: 'eat', t: BEAK_BITE_AT, pitch: 1.5, gain: 0.32, pan: 0.15 },
  { id: 'clang', t: BEAK_BITE_AT + 0.01, pitch: 0.9, gain: 0.25, pan: 0.15 },
  { id: 'hurt', t: BEAK_BITE_AT + 0.08, pitch: 1.1, gain: 0.3, pan: 0 },
  { id: 'rustle', t: 2.35, pitch: 1.1, gain: 0.35, pan: 0.3 },
  { id: 'rustle', t: 3.25, pitch: 1.2, gain: 0.35, pan: 0.3 },
  // The last slurp, the tail fin in last, and the gulp.
  { id: 'suck', t: SLURP_AT - 0.1, pitch: 0.7, gain: 0.9, pan: 0.1 },
  { id: 'rustle', t: SLURP_AT + 0.12, pitch: 1.4, gain: 0.4, pan: 0.2 },
  { id: 'eatBig', t: GULP_AT, pitch: 0.55, gain: 1, pan: 0 },
  { id: 'drop', t: GULP_AT + 0.02, pitch: 0.5, gain: 0.4, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.38, pitch: 0.55, gain: 0.45, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.78, pitch: 0.55, gain: 0.35, pan: 0 },
  { id: 'grow', t: SPURT, pitch: 0.9, gain: 0.75, pan: 0 },
  // The next one rows out of the dark, a puff of sand behind it; the "!"; the strike.
  { id: 'rustle', t: 8.9, pitch: 1.0, gain: 0.3, pan: 0.4 },
  { id: 'drop', t: SAND_FROM, pitch: 1.6, gain: 0.25, pan: 0.45 },
  { id: 'rustle', t: 10.2, pitch: 1.1, gain: 0.3, pan: 0.35 },
  { id: 'suck', t: 10.7, pitch: 0.85, gain: 0.25, pan: 0.35 },
  { id: 'spotted', t: SPOT_AT, pitch: 0.85, gain: 0.55, pan: 0.3 },
  { id: 'lunge', t: STRIKE_AT, pitch: 0.6, gain: 0.9, pan: 0.1 },
  { id: 'dash', t: STRIKE_AT + 0.1, pitch: 0.8, gain: 0.45, pan: 0.1 },
];
