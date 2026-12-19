import { GULP_AT, LOOP_S } from './story';
import { window01 } from '../short';

export interface Caption {
  readonly text: string;
  readonly y: number;
  readonly size: number;
  /** Shown over [from, to] seconds, fading at both ends; may run past the loop's ends, wrapping round. */
  readonly from: number;
  readonly to: number;
}

const FADE = 0.25;

/**
 * The captions; a "\n" breaks a line. "fits or not?" is up from frame 1 (it
 * spans the loop point). The fact line is one claim, checked: an octopus's
 * only hard part is its beak, so it fits through any gap the beak does
 * (Alaska Dept of Fish and Game; National Geographic).
 */
export const CAPTIONS: readonly Caption[] = [
  { text: 'fits or not?', y: 330, size: 124, from: -0.4, to: 2.5 },
  { text: 'how did THAT fit', y: 330, size: 118, from: GULP_AT + 0.2, to: 6.3 },
  { text: 'it’s still moving…', y: 340, size: 112, from: 6.6, to: 8.3 },
  { text: 'how did it get OUT', y: 330, size: 112, from: 8.5, to: 10.9 },
  { text: 'An octopus can squeeze\nthrough any gap\nbigger than its beak.', y: 300, size: 80, from: 11.4, to: 17.2 },
];

export const FACT = 'An octopus can squeeze through any gap bigger than its beak.';

export function captionAlpha(c: Caption, t: number): number {
  return Math.max(...[-LOOP_S, 0, LOOP_S].map((shift) => window01(t + shift, c.from, c.to, FADE)));
}
