import type { Caption } from '../gape/story';
import { GULP_AT } from './story';

/**
 * The captions; a "\n" breaks a line. Comment test variant B: "fits or not?"
 * is up from frame 1 (it spans the loop point) to about 1.3 s, high in the
 * safe area and clear of the jaws; "how did THAT fit" still lands on the gulp.
 */
export const FITS_OR_NOT: Caption = { text: 'fits or not?', y: 330, size: 116, from: -0.35, to: 1.3 };

export const CAPTIONS: readonly Caption[] = [
  FITS_OR_NOT,
  { text: 'it’s literally a BOX…', y: 370, size: 100, from: 1.65, to: 4.4 },
  { text: 'how did THAT fit', y: 390, size: 124, from: GULP_AT + 0.1, to: 8.3 },
  { text: 'your package\nhas arrived', y: 330, size: 104, from: 9.0, to: 11.2 },
];
