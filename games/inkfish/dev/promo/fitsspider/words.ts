import { fitsOrNot, type Caption } from '../fitsornot/words';
import { GULP_AT } from './story';

/** The captions; a "\n" breaks a line. One at a time, under the tag, above the jaws. */
export const FIT: Caption = { text: 'how did THAT fit', y: 450, size: 124, from: GULP_AT + 0.15, to: 7.0 };
/** The one true fact (Japanese spider crab, Macrocheira kaempferi: up to 3.7 m across its outstretched legs). */
export const FACT: Caption = { text: 'the biggest spider crabs are\n12 ft (3.7 m) claw to claw', y: 440, size: 84, from: 7.2, to: 10.25 };

export const CAPTIONS: readonly Caption[] = [fitsOrNot(1.3), FIT, FACT];
