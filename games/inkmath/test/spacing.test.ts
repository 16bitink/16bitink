import { describe, expect, it } from 'vitest';
import { afterReview, DAY_MS, REVIEW_DAYS, isDue } from '../src/engine/spacing';

const NOW = Date.UTC(2026, 11, 6, 9);

describe('spacing', () => {
  it('uses about 1, 3, 7, 14-21 and 30 days', () => {
    expect(REVIEW_DAYS[0]).toBe(1);
    expect(REVIEW_DAYS[1]).toBe(3);
    expect(REVIEW_DAYS[2]).toBe(7);
    expect(REVIEW_DAYS[3]).toBeGreaterThanOrEqual(14);
    expect(REVIEW_DAYS[3]).toBeLessThanOrEqual(21);
    expect(REVIEW_DAYS[4]).toBe(30);
  });

  it('moves to the next gap after a right review', () => {
    expect(afterReview({ interval: 0, due: NOW }, true, NOW)).toEqual({ interval: 1, due: NOW + 3 * DAY_MS });
    expect(afterReview({ interval: 4, due: NOW }, true, NOW)).toEqual({ interval: 4, due: NOW + 30 * DAY_MS });
  });

  it('steps back one gap after a miss', () => {
    expect(afterReview({ interval: 2, due: NOW }, false, NOW)).toEqual({ interval: 1, due: NOW + 3 * DAY_MS });
    expect(afterReview({ interval: 0, due: NOW }, false, NOW)).toEqual({ interval: 0, due: NOW + 1 * DAY_MS });
  });

  it('is due when the date has come', () => {
    expect(isDue({ due: NOW }, NOW)).toBe(true);
    expect(isDue({ due: NOW + 1 }, NOW)).toBe(false);
    expect(isDue({ due: null }, NOW)).toBe(false);
  });
});
