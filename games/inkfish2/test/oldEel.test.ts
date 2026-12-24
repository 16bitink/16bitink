import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/chapters';
import { makeField } from '../src/levels/field';
import { knotInWay, pickDen } from '../src/logic/oldEel';

const level = LEVELS.find((l) => l.number === 20)!;
const field = makeField(level);
const dens = field.holes.filter((h) => h.eel.old);

/** How many spots of open water, one unit apart, are safe behind each knot. */
function shelters(): number[] {
  const count = level.crystals.map(() => 0);
  for (let x = level.world.left; x < level.world.right; x++) {
    for (let y = level.world.bottom; y < (level.surface ?? level.world.top); y++) {
      if (field.solid(x, y) < 0.7) continue;
      const den = pickDen(dens, field.solid, x, y);
      const knot = den && knotInWay(den, level.crystals, field.solid, x, y);
      if (knot) count[level.crystals.indexOf(knot)]!++;
    }
  }
  return count;
}

describe('the Old Eel', () => {
  it('can be tricked into every knot from plenty of places', () => {
    for (const spots of shelters()) expect(spots).toBeGreaterThanOrEqual(25);
  });
  it('has more knots than it needs to bite', () => {
    expect(level.goal.kind === 'giant' && level.crystals.length > level.goal.hits).toBe(true);
  });
  it('stays home when you are far away or right on its hole', () => {
    const den = { x: 0, y: 0, ux: 1, uy: 0 };
    const open = (): number => 9;
    expect(pickDen([den], open, 30, 0)).toBeUndefined();
    expect(pickDen([den], open, 1, 0)).toBeUndefined();
    expect(pickDen([den], open, -8, 0)).toBeUndefined();
    expect(pickDen([den], open, 8, 0)).toBe(den);
  });
  it('would rather come from a new hole', () => {
    const [a, b] = [{ x: 0, y: 0, ux: 1, uy: 0 }, { x: 17.5, y: 0, ux: -1, uy: 0 }];
    expect(pickDen([a, b], () => 9, 8.5, 0)).toBe(a);
    expect(pickDen([a, b], () => 9, 8.5, 0, a)).toBe(b);
  });
});
