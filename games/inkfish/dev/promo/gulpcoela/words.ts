import type { Caption } from './story';
import { GULP_AT } from './story';

/**
 * The captions; a "\n" breaks a line. The joke: a "living fossil" whose kind
 * outlived the dinosaurs (66 million years ago)… until now; and coelacanths
 * were thought extinct until one turned up in 1938, so the next one is a
 * surprise. The first is up from frame 1 (it spans the loop point, like
 * gulpboxfish/'s "fits or not?"); one at a time.
 */
export const CAPTIONS: readonly Caption[] = [
  { text: 'survived the dinosaurs…', y: 370, size: 100, from: -0.35, to: 2.45 },
  { text: '…not this guy', y: 380, size: 120, from: 2.55, to: 4.6 },
  { text: 'how did THAT fit', y: 390, size: 124, from: GULP_AT + 0.1, to: 8.3 },
  { text: 'wait… weren’t they\nextinct?!', y: 340, size: 104, from: 9.0, to: 11.25 },
];
