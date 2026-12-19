import { ALARM_AT, ARRIVE_FROM, BITE_AT, GULP_AT, HEAVES, LUNGE_AT, SINK_AT, SURFACE_AT } from './story';
import type { SoundCue } from '../gape/story';

/** The soundtrack's cues, from the game's own effects. */
export const SOUNDS: readonly SoundCue[] = [
  // The goosefish creeps in: a little rustle, the lure's clicks.
  { id: 'click', t: 0.9, pitch: 0.7, gain: 0.25, pan: 0.3 },
  { id: 'rustle', t: 2.4, pitch: 0.6, gain: 0.3, pan: 0.2 },
  { id: 'click', t: 3.1, pitch: 0.6, gain: 0.3, pan: 0.3 },
  // The strike: water rushing in, the puffin's squawk, the splash.
  { id: 'suck', t: LUNGE_AT - 0.05, pitch: 0.55, gain: 0.7, pan: 0.1 },
  { id: 'lunge', t: LUNGE_AT, pitch: 0.5, gain: 0.9, pan: 0.1 },
  { id: 'squawk', t: ALARM_AT, pitch: 1.1, gain: 0.55, pan: -0.1 },
  { id: 'splash', t: SURFACE_AT, pitch: 0.7, gain: 0.9, pan: 0 },
  { id: 'eat', t: BITE_AT, pitch: 0.45, gain: 0.8, pan: 0.1 },
  // A heave at a time.
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'suck', t: h - 0.1, pitch: 0.5, gain: 0.6, pan: 0.1 },
    { id: 'lunge', t: h + 0.05, pitch: 0.4, gain: 0.4, pan: 0.1 },
  ]),
  { id: 'squawk', t: 7.3, pitch: 0.8, gain: 0.25, pan: -0.1 },
  // The last slurp, the gulp, the settling.
  { id: 'suck', t: GULP_AT - 0.2, pitch: 1.7, gain: 0.45, pan: 0.1 },
  { id: 'eatBig', t: GULP_AT, pitch: 0.55, gain: 1, pan: 0 },
  { id: 'drop', t: GULP_AT + 0.04, pitch: 0.5, gain: 0.35, pan: 0 },
  { id: 'splash', t: SINK_AT, pitch: 0.9, gain: 0.35, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.55, pitch: 0.5, gain: 0.35, pan: 0 },
  // The next puffin paddles in.
  { id: 'rustle', t: ARRIVE_FROM + 0.2, pitch: 1.1, gain: 0.3, pan: -0.4 },
  { id: 'splash', t: ARRIVE_FROM + 0.1, pitch: 1.3, gain: 0.2, pan: -0.4 },
  { id: 'rustle', t: ARRIVE_FROM + 1.8, pitch: 1.2, gain: 0.2, pan: -0.2 },
];
