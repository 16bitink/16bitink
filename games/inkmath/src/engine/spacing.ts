/**
 * Spaced review (design: "Learning engine"): a secure skill comes back after
 * about 1 day, 3 days, a week, 2-3 weeks and a month; a miss steps back one gap.
 */
export const DAY_MS = 24 * 60 * 60 * 1000;
export const REVIEW_DAYS: readonly number[] = [1, 3, 7, 17, 30];

export interface Spaced {
  readonly interval: number;
  readonly due: number | null;
}

export function afterReview(s: Spaced, correct: boolean, now: number): { interval: number; due: number } {
  const last = REVIEW_DAYS.length - 1;
  const interval = correct ? Math.min(s.interval + 1, last) : Math.max(s.interval - 1, 0);
  return { interval, due: now + REVIEW_DAYS[interval]! * DAY_MS };
}

export function isDue(s: { readonly due: number | null }, now: number): boolean {
  return s.due !== null && s.due <= now;
}

/** The first review date, when a skill becomes secure. */
export function firstDue(now: number): number {
  return now + REVIEW_DAYS[0]! * DAY_MS;
}
