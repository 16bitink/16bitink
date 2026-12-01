import { BITE_AT, GULP_AT, HEAVES, SLURP_AT, SPOT_AT, SPURT, type SoundCue } from './story';

/** The soundtrack's cues, from the game's own effects. */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1: the gull squawks and flaps, the bite.
  { id: 'squawk', t: 0.12, pitch: 1.0, gain: 0.7, pan: 0.2 },
  { id: 'rustle', t: 0.3, pitch: 1.3, gain: 0.45, pan: 0.2 },
  { id: 'eat', t: BITE_AT, pitch: 0.5, gain: 0.85, pan: 0.15 },
  { id: 'squawk', t: BITE_AT + 0.12, pitch: 1.2, gain: 0.5, pan: 0.2 },
  // Back into the sea with it.
  { id: 'splash', t: 1.42, pitch: 0.7, gain: 0.95, pan: 0.1 },
  { id: 'drop', t: 1.5, pitch: 0.6, gain: 0.35, pan: 0.1 },
  { id: 'rustle', t: 1.7, pitch: 0.8, gain: 0.35, pan: 0.2 },
  // The heaves.
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'suck', t: h, pitch: 0.5, gain: 0.6, pan: 0.1 },
    { id: 'lunge', t: h + 0.05, pitch: 0.45, gain: 0.45, pan: 0.1 },
  ]),
  // The feet, kicking last.
  { id: 'click', t: 3.95, pitch: 1.1, gain: 0.4, pan: 0.3 },
  { id: 'click', t: 4.2, pitch: 1.25, gain: 0.4, pan: 0.3 },
  // The last slurp and the gulp.
  { id: 'suck', t: SLURP_AT - 0.1, pitch: 0.7, gain: 0.9, pan: 0.1 },
  { id: 'suck', t: GULP_AT - 0.2, pitch: 1.9, gain: 0.45, pan: 0.15 },
  { id: 'eatBig', t: GULP_AT, pitch: 0.6, gain: 1, pan: 0 },
  { id: 'drop', t: GULP_AT + 0.02, pitch: 0.5, gain: 0.35, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.4, pitch: 0.55, gain: 0.4, pan: 0 },
  { id: 'grow', t: SPURT, pitch: 0.9, gain: 0.75, pan: 0 },
  // The next gull, calling as it glides; it sees the fish; the leap.
  { id: 'squawk', t: 8.9, pitch: 0.9, gain: 0.3, pan: -0.5 },
  { id: 'squawk', t: 10.2, pitch: 0.95, gain: 0.35, pan: -0.2 },
  { id: 'spotted', t: SPOT_AT, pitch: 0.85, gain: 0.55, pan: 0.1 },
  { id: 'dash', t: SPOT_AT + 0.12, pitch: 0.7, gain: 0.5, pan: 0 },
  { id: 'lunge', t: 11.55, pitch: 0.6, gain: 0.8, pan: 0.05 },
  { id: 'splash', t: 11.55, pitch: 0.9, gain: 0.9, pan: 0.05 },
];
