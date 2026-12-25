import { describe, expect, it } from 'vitest';
import { mainHue, recolor, toHsl } from '../src/engine/dye';

/** Mostly blue, with pink fins, a dark line, and an empty corner. */
const fish = (): Uint8ClampedArray => new Uint8ClampedArray([...Array(6).fill([40, 60, 220, 255]).flat(), ...Array(2).fill([240, 60, 200, 255]).flat(), 10, 10, 12, 255, 9, 8, 7, 0]);
const hueAt = (px: Uint8ClampedArray, i: number): number => toHsl(px[i * 4]!, px[i * 4 + 1]!, px[i * 4 + 2]!)[0];

describe('fish in another colour', () => {
  it('turns the body to the colour and keeps the fins different from it', () => {
    const before = fish();
    const px = fish();
    recolor(px, '#6dff6a');
    expect(Math.abs(hueAt(px, 0) - 119)).toBeLessThan(25);
    const apart = (p: Uint8ClampedArray): number => (hueAt(p, 6) - hueAt(p, 0) + 360) % 360;
    expect(apart(px)).toBeGreaterThan(20);
    expect(apart(px)).toBeLessThan(apart(before));
  });
  it('keeps light, dark and what is not fish', () => {
    const px = fish();
    recolor(px, '#ff4a4a');
    expect(toHsl(px[0]!, px[1]!, px[2]!)[2]).toBeCloseTo(toHsl(40, 60, 220)[2], 1);
    expect(px[32]!).toBeLessThan(16);
    expect([...px.slice(36)]).toEqual([9, 8, 7, 0]);
  });
  it('makes the fish darker and richer for a deep colour, and leaves out the violet', () => {
    const px = fish();
    recolor(px, '#0a37ac');
    const [h, s, l] = toHsl(px[0]!, px[1]!, px[2]!);
    expect(Math.abs(h - 223)).toBeLessThan(15);
    expect(l).toBeLessThan(toHsl(40, 60, 220)[2] * 0.8);
    expect(s).toBeGreaterThan(toHsl(40, 60, 220)[1]);
    expect(s).toBeLessThanOrEqual(1);
    expect(hueAt(px, 6)).toBeLessThan(255);
  });
  it('makes a silver body and leaves the fins pink', () => {
    const px = fish();
    recolor(px, '#e6eeff');
    expect(toHsl(px[0]!, px[1]!, px[2]!)[1]).toBeLessThan(0.3);
    expect(toHsl(px[24]!, px[25]!, px[26]!)[1]).toBeGreaterThan(0.4);
    expect(Math.abs(hueAt(px, 6) - hueAt(fish(), 6))).toBeLessThan(3);
  });
  it('finds the middle of the strong colours', () => {
    expect(mainHue(fish())).toBeGreaterThan(230);
    expect(mainHue(fish())).toBeLessThan(265);
  });
});
