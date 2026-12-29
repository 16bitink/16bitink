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

/** A leap without a spring reaches this high, for sure. */
export const EASY_LEAP = 4.2;
/** The arrow chooses between so many, the nearest ones. */
const CHOICES = 3;
/** They never stand still. Seen in steps this wide, the way to them is not new all the time. */
const STEPS = 4;
export interface Hop { /** Where the water is left for it. */ readonly x: number; /** The animal itself. */ readonly aim: readonly [number, number] }
/** Where to leap for the animals you can eat, the nearest first: right under the low ones, or on a spring when all of them are high up. `open`: whether you can leave the water at `x`. */
export function hopsFor(meals: readonly { readonly x: number; readonly y: number }[], you: number, surface: number, springs: readonly number[], open: (x: number) => boolean): readonly Hop[] {
  const near = [...meals].sort((a, b) => Math.abs(a.x - you) - Math.abs(b.x - you));
  const under = near.filter((f) => f.y - surface <= EASY_LEAP).map((f): Hop => ({ x: Math.round(f.x / STEPS) * STEPS, aim: [f.x, f.y] })).filter((h) => open(h.x));
  if (under.length || !springs.length) return under.slice(0, CHOICES);
  return near.slice(0, CHOICES).map((f) => ({ x: springs.reduce((a, b) => (Math.abs(b - f.x) < Math.abs(a - f.x) ? b : a)), aim: [f.x, f.y] }));
}
