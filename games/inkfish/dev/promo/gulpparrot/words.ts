import type { Caption } from '../gape/story';
import { BEAK_BITE_AT, GULP_AT, SAND_FROM } from './story';

/** The captions; a "\n" breaks a line. Lower case, meme style, one at a time, all inside the safe area. */
export const CAPTIONS: readonly Caption[] = [
  { text: 'a WHOLE\nparrotfish?!', y: 330, size: 112, from: -0.35, to: 1.45 },
  { text: 'it chews CORAL\nfor fun…', y: 330, size: 104, from: BEAK_BITE_AT - 0.3, to: 4.4 },
  { text: 'how did THAT fit', y: 390, size: 124, from: GULP_AT + 0.1, to: 8.3 },
  { text: 'who makes the\nbeach now?', y: 330, size: 108, from: SAND_FROM + 0.15, to: 11.2 },
];
