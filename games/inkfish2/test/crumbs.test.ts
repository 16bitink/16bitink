import { expect, it } from 'vitest';
import { trueDistance } from '../src/levels/distance';

const box = { left: -10, right: 10, bottom: -10, top: 10 };
const disc = (x: number, y: number, cx: number, r: number): number => Math.hypot(x - cx, y) - r;

it('clears loose crumbs of rock, and keeps every real rock as it was', () => {
  const rock = trueDistance((x, y) => disc(x, y, -4, 2), box);
  const both = trueDistance((x, y) => Math.min(disc(x, y, -4, 2), disc(x, y, 3, 0.35)), box);
  for (const [x, y] of [[3, 0], [3.2, 0.1], [0, 0], [-4, 0], [-1.9, 0], [6, 5]] as const) expect(both(x, y)).toBeCloseTo(rock(x, y), 5);
  expect(both(3, 0)).toBeGreaterThan(4);
  expect(both(-4, 0)).toBeLessThan(-1);
});

it('keeps a small rock that is big enough to be one', () => {
  expect(trueDistance((x, y) => disc(x, y, 3, 0.7), box)(3, 0)).toBeLessThan(0);
});
