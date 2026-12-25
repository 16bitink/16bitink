import { describe, expect, it } from 'vitest';
import { HALF, margins, standAt } from '../src/logic/view';

const LAPTOP = [1440, 800] as const;
const SIDEWAYS = [844, 390] as const;
const SMALL = [667, 375] as const;
const UPRIGHT = [390, 844] as const;
const far = (size: number): number => 15.5 + size * 6.5;
const pxPerUnit = (size: number, [w, h]: readonly [number, number]): number => h / (2 * HALF * standAt(far(size), w, h));

describe('the camera', () => {
  it('stays where it was on a laptop', () => {
    expect(standAt(20, ...LAPTOP)).toBe(20);
    expect(margins(far(0.45), ...LAPTOP)).toEqual({ side: expect.closeTo(8.9, 0), floor: expect.closeTo(6, 1), up: 0 });
    expect(margins(far(1), ...LAPTOP)).toEqual({ side: 9, floor: 6, up: 0 });
  });
  it('comes closer on a phone, so the fish is at least two thirds of its size on a laptop', () => {
    for (const phone of [SIDEWAYS, SMALL, UPRIGHT]) for (const size of [0.45, 1, 1.5]) expect(pxPerUnit(size, phone)).toBeGreaterThan(pxPerUnit(size, LAPTOP) * 0.65);
  });
  it('still shows a hunter in time on a phone held sideways', () => {
    for (const [w, h] of [SIDEWAYS, SMALL]) expect(standAt(far(0.45), w, h) * HALF * 2 * (w / h)).toBeGreaterThan(12);
  });
  it('keeps the edges of a level in the picture on every screen', () => {
    for (const [w, h] of [LAPTOP, SIDEWAYS, SMALL, UPRIGHT]) for (const size of [0.45, 0.76, 1, 1.5]) {
      const z = standAt(far(size), w, h);
      const m = margins(z, w, h);
      expect(m.side).toBeLessThanOrEqual((z * HALF * w) / h + 1e-9);
      // The lowest a fish swims is its own half height above the floor of the level.
      expect(m.floor - 0.7 - z * HALF).toBeLessThanOrEqual(0.36);
    }
  });
});
