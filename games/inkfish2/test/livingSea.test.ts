import { describe, expect, it } from 'vitest';
import { DAY, daylightAt, isNight, nightAt } from '../src/logic/day';
import { isMealFor, LOOKS, quarryOf, scares } from '../src/logic/foodChain';
import { inSight } from '../src/play/world';

describe('the day over the open sea', () => {
  it('begins bright, and most of it is day', () => {
    expect(nightAt(0)).toBe(0);
    const dark = Array.from({ length: DAY }, (_, s) => isNight(s)).filter(Boolean).length;
    expect(dark / DAY).toBeGreaterThan(0.25);
    expect(dark / DAY).toBeLessThan(0.4);
  });
  it('changes slowly, also at midnight of the clock, and is never black', () => {
    for (let s = 0; s < DAY * 2; s++) {
      expect(Math.abs(nightAt(s + 1) - nightAt(s))).toBeLessThan(0.05);
      expect(daylightAt(s)).toBeGreaterThan(0.3);
    }
  });
});

describe('the food chain', () => {
  const hunter = { x: 0, y: 0, size: 1.2 };
  it('sends a hunter after the nearest fish it can swallow', () => {
    const [near, far, big, away] = [{ x: 3, y: 0, size: 0.7 }, { x: 5, y: 0, size: 0.7 }, { x: 1, y: 0, size: 1.1 }, { x: LOOKS + 1, y: 0, size: 0.7 }];
    expect(quarryOf(hunter, [away, big, far, near])).toBe(near);
    expect(quarryOf(hunter, [away, big])).toBeUndefined();
    expect(isMealFor(1.2, 0.05)).toBe(false);
  });
  it('frightens the fish it is after from farther than the others', () => {
    expect(scares(4, 1, true)).toBe(true);
    expect(scares(4, 1, false)).toBe(false);
  });
});

describe('what the screen shows', () => {
  const sight = { x: 100, y: -10, across: 16, up: 9 };
  it('counts a fish as seen until its tail is gone too', () => {
    expect(inSight({ sight }, 117, -10, 1)).toBe(true);
    expect(inSight({ sight }, 121, -10, 1)).toBe(false);
    expect(inSight({ sight }, 121, -10, 2.5)).toBe(true);
    expect(inSight({ sight }, 100, 4, 1)).toBe(false);
  });
  it('has no meaning in a level', () => expect(inSight({}, 0, 0, 1)).toBe(false));
});
