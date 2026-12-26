/** Everything written on the picture. */
import { window01 } from '../timing';
import { BEAT, LOOP_S } from './beats';

export interface Line { readonly text: string; readonly from: number; readonly to: number; readonly size: number }
/** A line may begin before 0: then it shows at the end of the loop too, so the seam cuts through nothing. */
export const LINES: readonly Line[] = [
  { text: 'who gets eaten last?', from: -0.45, to: 2.2, size: 100 },
  { text: 'this one?', from: BEAT.snap2 + 0.35, to: BEAT.dark, size: 112 },
  { text: 'THIS one?!', from: BEAT.snap3 + 0.15, to: BEAT.engulf - 0.15, size: 128 },
  { text: '…nobody.', from: BEAT.out - 0.05, to: LOOP_S - 0.8, size: 112 },
  { text: 'it’s a circle', from: BEAT.out + 0.2, to: LOOP_S - 0.8, size: 100 },
];
export const LINE_Y = 385;
/** The last two stand under each other. */
export const LINE_GAP = 118;
const FADE_S = 0.16;
export const lineAlpha = (line: Line, t: number): number => Math.max(window01(t, line.from, line.to, FADE_S), window01(t - LOOP_S, line.from, line.to, FADE_S));

export const CREDIT = { text: 'InkFish 2 · 16bit.ink', y: 1292, size: 46, alpha: 0.8 } as const;
/** In at 40% of the loop, gone 0.6 s before it starts again. */
export const creditAlpha = (t: number): number => CREDIT.alpha * window01(t, 0.4 * LOOP_S, LOOP_S - 0.6, 0.4);
