import type { SoundCue } from '../gape/story';
import { BURP_AT, CARD, GULP_AT, HEAVES, LET_GO, LOOP_S, PINCH_AT, PINCH_REACH, POKE_POP, POKE_PULL, SLURP_AT } from './story';

/** The soundtrack's cues, from the game's own effects: claws clicking, the pinch, the heaves, the gulp, the spaghetti slurp, a burp. */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1: the grip lands (the lunge before the cut leads into it).
  { id: 'eat', t: 0, pitch: 0.5, gain: 0.6, pan: 0.1 },
  { id: 'click', t: 0.02, pitch: 0.7, gain: 0.5, pan: 0.2 },
  // Legs scrabbling, claws snapping.
  { id: 'rustle', t: 0.3, pitch: 1.1, gain: 0.4, pan: 0.35 },
  { id: 'click', t: 0.62, pitch: 0.9, gain: 0.45, pan: 0.35 },
  { id: 'click', t: 0.95, pitch: 1.05, gain: 0.4, pan: 0.3 },
  { id: 'rustle', t: PINCH_REACH, pitch: 1.2, gain: 0.35, pan: 0.2 },
  // The pinch on his lip, and his cartoon "ouch".
  { id: 'click', t: PINCH_AT, pitch: 0.6, gain: 1, pan: 0.1 },
  { id: 'clang', t: PINCH_AT, pitch: 0.9, gain: 0.3, pan: 0.1 },
  { id: 'hurt', t: PINCH_AT + 0.06, pitch: 1.25, gain: 0.4, pan: 0 },
  // The heaves; the claw lets go at the first.
  ...HEAVES.flatMap((h): SoundCue[] => [
    { id: 'suck', t: h, pitch: 0.5, gain: 0.6, pan: 0.1 },
    { id: 'lunge', t: h + 0.05, pitch: 0.45, gain: 0.45, pan: 0.1 },
  ]),
  { id: 'click', t: LET_GO + 0.18, pitch: 1.1, gain: 0.45, pan: 0.2 },
  { id: 'rustle', t: 3.2, pitch: 1.3, gain: 0.35, pan: 0.25 },
  // The last slurp and the gulp.
  { id: 'suck', t: SLURP_AT - 0.1, pitch: 0.7, gain: 0.9, pan: 0.1 },
  { id: 'rustle', t: SLURP_AT + 0.1, pitch: 1.5, gain: 0.35, pan: 0.15 },
  { id: 'eatBig', t: GULP_AT, pitch: 0.6, gain: 1, pan: 0 },
  { id: 'drop', t: GULP_AT + 0.02, pitch: 0.5, gain: 0.35, pan: 0 },
  { id: 'eat', t: GULP_AT + 0.33, pitch: 0.55, gain: 0.4, pan: 0 },
  // The last leg, slurped in like spaghetti: a long suck and a pop.
  { id: 'suck', t: POKE_PULL - 0.05, pitch: 1.7, gain: 0.6, pan: 0.15 },
  { id: 'eat', t: POKE_POP, pitch: 1.35, gain: 0.75, pan: 0.1 },
  { id: 'burp', t: BURP_AT, pitch: 1, gain: 0.8, pan: 0 },
  // The next meal: a sting, then the lunge across the cut.
  { id: 'spotted', t: CARD.from, pitch: 0.7, gain: 0.55, pan: 0 },
  { id: 'lunge', t: LOOP_S - 0.24, pitch: 0.6, gain: 0.85, pan: 0.1 },
  { id: 'dash', t: LOOP_S - 0.14, pitch: 0.8, gain: 0.45, pan: 0.1 },
];
