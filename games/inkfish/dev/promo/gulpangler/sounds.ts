import { BITE_AT, FLASH_AT, GULP_AT, HEAVES, LIGHT_ON, POKE_POP, POKE_PULL, SLURP_AT, SPOT_AT, SPURT, STRIKE_AT, type SoundCue } from './story';

/** The soundtrack's cues, from the game's own effects (the series' cues, with the lure's zaps and clicks in place of the lobster's claws). */
export const SOUNDS: readonly SoundCue[] = [
  // The strike: water rushing in, the bite.
  { id: 'suck', t: 0.05, pitch: 0.6, gain: 0.8, pan: 0.1 },
  { id: 'eat', t: BITE_AT, pitch: 0.45, gain: 0.8, pan: 0.15 },
  { id: 'clang', t: BITE_AT, pitch: 0.4, gain: 0.12, pan: 0.15 },
  // The struggle: fins paddling, a heave at a time.
  { id: 'rustle', t: 1.3, pitch: 0.8, gain: 0.45, pan: 0.3 },
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'suck', t: h, pitch: 0.5, gain: 0.6, pan: 0.1 },
    { id: 'lunge', t: h + 0.05, pitch: 0.45, gain: 0.45, pan: 0.1 },
  ]),
  // FLASH in the viper's face, and the wince.
  { id: 'zap', t: FLASH_AT - 0.02, pitch: 1.3, gain: 0.55, pan: 0.2 },
  { id: 'powerup', t: FLASH_AT, pitch: 1.6, gain: 0.25, pan: 0.2 },
  { id: 'spotted', t: FLASH_AT + 0.08, pitch: 1.3, gain: 0.3, pan: 0 },
  { id: 'rustle', t: 3.25, pitch: 1, gain: 0.35, pan: 0.3 },
  // The last slurp and the gulp.
  { id: 'suck', t: SLURP_AT - 0.1, pitch: 0.7, gain: 0.9, pan: 0.1 },
  { id: 'suck', t: GULP_AT - 0.2, pitch: 1.9, gain: 0.45, pan: 0.15 },
  { id: 'eatBig', t: GULP_AT, pitch: 0.6, gain: 1, pan: 0 },
  { id: 'drop', t: GULP_AT + 0.02, pitch: 0.5, gain: 0.35, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.38, pitch: 0.55, gain: 0.45, pan: 0 },
  // The rod, slurped in like spaghetti, and the pop: the light goes in.
  { id: 'suck', t: POKE_PULL - 0.05, pitch: 1.6, gain: 0.5, pan: 0.15 },
  { id: 'eat', t: GULP_AT + 0.78, pitch: 0.55, gain: 0.3, pan: 0 },
  { id: 'eat', t: POKE_POP, pitch: 1.3, gain: 0.7, pan: 0.1 },
  { id: 'grow', t: SPURT, pitch: 0.9, gain: 0.75, pan: 0 },
  // The light inside blinks, and goes out.
  { id: 'click', t: 7.1, pitch: 0.5, gain: 0.4, pan: 0 },
  { id: 'click', t: 7.22, pitch: 0.6, gain: 0.3, pan: 0 },
  // The next lure clicks on in the dark; the "!"; the strike.
  { id: 'click', t: LIGHT_ON, pitch: 0.9, gain: 0.5, pan: 0.35 },
  { id: 'zap', t: LIGHT_ON + 0.25, pitch: 0.7, gain: 0.15, pan: 0.35 },
  { id: 'rustle', t: 10.0, pitch: 0.7, gain: 0.25, pan: 0.35 },
  { id: 'click', t: 11.0, pitch: 0.8, gain: 0.35, pan: 0.35 },
  { id: 'spotted', t: SPOT_AT, pitch: 0.85, gain: 0.55, pan: 0.3 },
  { id: 'lunge', t: STRIKE_AT, pitch: 0.6, gain: 0.9, pan: 0.1 },
  { id: 'dash', t: STRIKE_AT + 0.1, pitch: 0.8, gain: 0.45, pan: 0.1 },
];
