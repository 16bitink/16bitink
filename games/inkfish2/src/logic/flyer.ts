/** Sizes of the gentle animals over the water. They follow the rule for fish: what is no bigger than you is a meal. */
import { sizeOf } from './growth';

/** Of every three, two are a meal right now and one waits until you have grown. */
const SMALL = 0.78;
const MIDDLE = 0.95;
const NEXT = 0.97;

/** How big number `i` is when you have grown to `step` in a level that ends at `full`. */
export function flyerSize(i: number, step: number, full: number): number {
  if (i % 3 === 0) return SMALL * sizeOf(step);
  if (i % 3 === 1 || step >= full) return MIDDLE * sizeOf(step);
  return NEXT * sizeOf(step + 1);
}

/** The open place nearest to `x` between two ends, looking both ways. `x` itself when nothing is open. */
export function nearestOpen(x: number, from: number, to: number, open: (x: number) => boolean): number {
  for (let d = 0; d <= to - from; d++) for (const at of [x - d, x + d]) if (at >= from && at <= to && open(at)) return at;
  return x;
}
