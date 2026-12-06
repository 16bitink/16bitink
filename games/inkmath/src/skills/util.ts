import { int, type Rng } from '../core/rng';
import type { Limits } from '../core/types';

/** Digit at a place (0 ones, 1 tens, 2 hundreds). */
export const digitAt = (n: number, place: number): number => Math.floor(n / 10 ** place) % 10;

/** How many digits the biggest number below the limit has (1000 → 3, 100 → 2). */
export function placesFor(limits: Limits): number {
  return Math.max(1, String(Math.max(1, limits.max - 1)).length);
}

/** A whole number with exactly `places` digits that fits the limits. */
export function numberWithPlaces(rng: Rng, limits: Limits, places: number, opts: { noZero?: boolean } = {}): number {
  const lo = Math.max(limits.min, places === 1 ? 0 : 10 ** (places - 1));
  const hi = Math.min(limits.max, 10 ** places - 1);
  for (let tries = 0; tries < 200; tries++) {
    const n = int(rng, lo, hi);
    if (opts.noZero && String(n).includes('0')) continue;
    return n;
  }
  return lo;
}

/** The place value step sizes the limits allow: 1, 10, 100 for 1,000. */
export function placeSizes(limits: Limits): number[] {
  return Array.from({ length: placesFor(limits) }, (_, p) => 10 ** p);
}

export const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

/** Draws until `ok` holds (generators keep to rules by rejection, never by luck). */
export function until<T>(make: () => T, ok: (x: T) => boolean, what: string, tries = 500): T {
  for (let i = 0; i < tries; i++) {
    const x = make();
    if (ok(x)) return x;
  }
  throw new Error(`no item found: ${what}`);
}
