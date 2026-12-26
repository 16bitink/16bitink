import { describe, expect, it } from 'vitest';
import { atlasOf } from '../src/map/atlas';
import { slopeAt } from '../src/map/slope';

describe('the way through the level map', () => {
  it('rises and falls between its points', () => {
    expect(slopeAt([[0, 0], [10, -5], [20, 5]], 5)).toBe(-2.5);
    expect(slopeAt([[0, 0], [10, -5], [20, 5]], 15)).toBe(0);
  });
  it('stays level past both ends, where you can still scroll a little', () => {
    expect(slopeAt([[0, 2], [10, -5], [20, 5]], 22)).toBe(5);
    expect(slopeAt([[0, 2], [10, -5], [20, 5]], -3)).toBe(2);
  });
  it.each([1, 2, 3])('never jumps anywhere on the map of chapter %i', (chapter) => {
    const { nodes, door, back } = atlasOf(chapter, 10);
    const way = [...(back ? [back] : []), ...nodes, door];
    for (let x = way[0]![0] - 3; x < door[0] + 3; x += 0.1) expect(Math.abs(slopeAt(way, x + 0.1) - slopeAt(way, x)), `at ${x}`).toBeLessThan(0.5);
  });
});
