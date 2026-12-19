import type { SoundCue } from '../gape/story';
import { BITE_AT, CARD, HUFF_AT, LOOP_S, SPIKED_AT, SPIT_AT } from './story';

/** The soundtrack's cues, from the game's own effects: the bite, the prick, the spit (a boing), a huff. */
export const SOUNDS: readonly SoundCue[] = [
  // Frame 1: the grip lands (the lunge before the cut leads into it); spines rattling.
  { id: 'eat', t: 0, pitch: 0.5, gain: 0.6, pan: 0.1 },
  { id: 'rustle', t: 0.35, pitch: 1.3, gain: 0.35, pan: 0.3 },
  { id: 'rustle', t: 0.95, pitch: 1.45, gain: 0.3, pan: 0.3 },
  // The bite down, and "Spiked!": the game's own hurt, with a jab.
  { id: 'eat', t: BITE_AT, pitch: 0.45, gain: 0.8, pan: 0.1 },
  { id: 'zap', t: SPIKED_AT, pitch: 1.6, gain: 0.35, pan: 0.1 },
  { id: 'smash', t: SPIKED_AT, pitch: 1.5, gain: 0.3, pan: 0.1 },
  { id: 'hurt', t: SPIKED_AT + 0.04, pitch: 1.2, gain: 0.55, pan: 0 },
  // The spit: a puff and a boing as it shoots off.
  { id: 'yuck', t: SPIT_AT - 0.04, pitch: 1.1, gain: 0.5, pan: 0.05 },
  { id: 'suck', t: SPIT_AT, pitch: 1.4, gain: 0.5, pan: 0.15 },
  { id: 'free', t: SPIT_AT + 0.05, pitch: 1.3, gain: 0.55, pan: 0.35 },
  { id: 'dash', t: SPIT_AT + 0.06, pitch: 1.1, gain: 0.45, pan: 0.4 },
  { id: 'rustle', t: SPIT_AT + 0.6, pitch: 1.2, gain: 0.25, pan: 0.5 },
  // The pout: a huff.
  { id: 'drop', t: SPIT_AT + 0.75, pitch: 0.7, gain: 0.3, pan: 0 },
  { id: 'suck', t: HUFF_AT, pitch: 0.9, gain: 0.35, pan: 0 },
  // The vote: a sting, then the lunge across the cut.
  { id: 'spotted', t: CARD.from, pitch: 0.75, gain: 0.55, pan: 0 },
  { id: 'lunge', t: LOOP_S - 0.24, pitch: 0.6, gain: 0.85, pan: 0.1 },
  { id: 'dash', t: LOOP_S - 0.14, pitch: 0.8, gain: 0.45, pan: 0.1 },
];
