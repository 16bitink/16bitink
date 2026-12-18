import type { Rng } from './rng';
import { rangeOf } from './rng';

/**
 * Fury mode (the wishlist's hot chili): eat a chili pepper and for 5 s you
 * can bite any fish, however big, bosses excepted. A reusable pickup: a
 * level opts in with `modifiers.chili` (seconds between peppers); no
 * campaign level has it yet.
 */
export const FURY = {
  seconds: 5,
  /** The first pepper sinks this soon (s), so the day shows it early. */
  first: 6,
  /** A pepper's spread around the level's own gap (s). */
  jitter: 3,
  /** A fury meal counts for at most this many times the player's size (a huge fish isn't a whole level of growth). */
  mealCap: 1.5,
} as const;

/** When the next pepper sinks, s of play: `every` seconds, a little either way. */
export function nextChili(seconds: number, every: number, rng: Rng, first = false): number {
  return first ? seconds + FURY.first : seconds + Math.max(5, every + rangeOf(rng, -FURY.jitter, FURY.jitter));
}

/** Seconds of fury left at `now` (ms), for a fury ending at `until` (ms). */
export const furyLeft = (until: number, now: number): number => Math.max(0, (until - now) / 1000);

/** Share of the fury left, 1 down to 0: the countdown ring. */
export const furyShare = (until: number, now: number): number => Math.min(1, furyLeft(until, now) / FURY.seconds);

/** Whether fury lets the player bite this fish: anything but a giant. */
export const furyBites = (role: 'normal' | 'bounty' | 'boss'): boolean => role !== 'boss';

/** The size a fury meal counts for: its own, up to `mealCap` times the player's. */
export const furyMeal = (fishSize: number, playerSize: number): number => Math.min(fishSize, playerSize * FURY.mealCap);

/** HUD line while fury lasts, e.g. "Hot chili 0:04". */
export const furyStatus = (left: number): string => (left > 0 ? `Hot chili 0:${String(Math.ceil(left)).padStart(2, '0')}` : '');
