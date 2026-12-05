import { describe, expect, it } from 'vitest';
import { BURP_DELAY_MS, burpPitch, burpsAfter, MIN_GAP_MS } from '../src/audio/recipes';

describe('burp', () => {
  it('follows a big meal, never a snack', () => {
    expect(burpsAfter(50, 60)).toBe(true);
    expect(burpsAfter(20, 60)).toBe(false);
  });

  it('comes a moment after the gulp, and not twice in a row', () => {
    expect(BURP_DELAY_MS).toBeGreaterThan(150);
    expect(MIN_GAP_MS.burp).toBeGreaterThanOrEqual(1500);
  });

  it('is deeper the bigger you are', () => {
    expect(burpPitch(120)).toBeLessThan(burpPitch(20));
    expect(burpPitch(1)).toBeLessThanOrEqual(1.4);
    expect(burpPitch(10_000)).toBeGreaterThanOrEqual(0.5);
  });
});
