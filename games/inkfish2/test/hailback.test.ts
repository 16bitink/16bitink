import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/chapters';
import { floorBelow, makeField, roofAbove } from '../src/levels/field';
import { AFTER_BITE, FREEZE_TIME, stepChill } from '../src/logic/cold';
import { arenaOf, cracks, DEEPEST, SHALLOWEST } from '../src/logic/hailback';
import { iceHop, SMASH_UP } from '../src/logic/ice';
import { fresh } from '../src/logic/evolve';
import { swimSpeed } from '../src/logic/growth';

const level = LEVELS.find((l) => l.number === 30)!;
const field = makeField(level);
const arena = arenaOf(level, field);

describe('the Hailback', () => {
  it('has a wide arena with no rock in its way', () => {
    expect(arena.right - arena.left).toBeGreaterThan(60);
    for (let x = arena.left; x <= arena.right; x++) for (const y of [DEEPEST, SHALLOWEST]) expect(field.solid(x, y), `${x},${y}`).toBeGreaterThan(1);
  });
  it('can be lured under a row of icicles from both sides of each', () => {
    const icicles = level.icicles ?? [];
    for (const side of [-1, 1]) {
      const row = icicles.map(([x]) => x).filter((x) => x * side > 0);
      expect(row.length).toBeGreaterThanOrEqual(3);
      // Room for you on the one side of the row and for it on the other.
      expect(Math.min(...row) - arena.left).toBeGreaterThan(5);
      expect(arena.right - Math.max(...row)).toBeGreaterThan(5);
    }
    for (const [x, y] of icicles) {
      expect(roofAbove(field, x, y)).toBeGreaterThan(SHALLOWEST + 2);
      expect(floorBelow(field, x, y)).toBeLessThan(DEEPEST);
    }
  });
  it('loses its ice to a dash while frozen, never to a swim', () => {
    expect(cracks(true, SMASH_UP + 1)).toBe(true);
    expect(cracks(false, 20)).toBe(false);
    expect(cracks(true, swimSpeed(fresh()))).toBe(false);
    expect(iceHop(0)).toBeGreaterThan(0);
  });
});

describe('cold water', () => {
  const after = (chill: number, seconds: number, cold: boolean, vent: boolean, heart = 0): number => {
    let c = chill;
    for (let i = 0; i < seconds * 60; i++) c = stepChill(c, 1 / 60, cold, vent, heart);
    return c;
  };
  it('takes its time, and a vent warms you quickly', () => {
    expect(after(0, FREEZE_TIME * 0.9, true, false)).toBeLessThan(1);
    expect(after(0, FREEZE_TIME * 1.1, true, false)).toBe(1);
    expect(after(1, 1.6, true, true)).toBe(0);
    expect(after(1, 5, false, false)).toBe(0);
  });
  it('bites later with a Warm heart, and leaves you time after a bite', () => {
    expect(after(0, FREEZE_TIME * 1.1, true, false, 1)).toBeLessThan(0.8);
    expect(after(AFTER_BITE, 5, true, false)).toBeLessThan(1);
  });
});
