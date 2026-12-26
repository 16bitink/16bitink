import { fitsOrNot, type Caption } from '../fitsornot/words';

/** The captions; a "\n" breaks a line. One at a time, under the tag, above the action. */
/** Frame 1's question, a little lower than usual: two tags sit above it. */
export const HOOK: Caption = { ...fitsOrNot(1.3), y: 474 };
export const NOPE: Caption = { text: 'NOPE.', y: 490, size: 160, from: 5.0, to: 6.4 };
export const SCORE: Caption = { text: 'anemone 1, Fang 0', y: 474, size: 122, from: 6.45, to: 7.85 };
/** The one true fact, in one place. */
export const FACT_TEXT = 'its slimy coat helps protect it\nfrom the anemone’s sting';
export const FACT: Caption = { text: FACT_TEXT, y: 452, size: 98, from: 7.95, to: 10.8 };
export const CAPTIONS: readonly Caption[] = [HOOK, NOPE, SCORE, FACT];

/** Beside the series tag: the viewers voted for this meal (docs/series-fits-or-not.md). */
export const PICKED = 'you picked it';
/** In Fang's dream bubble. */
export const NEXT = 'next: ???';
