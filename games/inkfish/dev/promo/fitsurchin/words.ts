import { fitsOrNot, type Caption } from '../fitsornot/words';
import { SPIT_AT } from './story';

/** The captions; a "\n" breaks a line. One at a time, under the tag, above the jaws. */
export const NOPE: Caption = { text: 'NOPE.', y: 480, size: 160, from: SPIT_AT + 0.85, to: 6.0 };
/** The one true fact: sea otters eat sea urchins by choice, a staple of their diet. */
export const FACT: Caption = { text: 'sea otters eat these…\non purpose', y: 440, size: 104, from: 6.2, to: 10.2 };

export const CAPTIONS: readonly Caption[] = [fitsOrNot(1.3), NOPE, FACT];
