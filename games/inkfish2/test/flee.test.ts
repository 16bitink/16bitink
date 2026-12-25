import { describe, expect, it } from 'vitest';
import { fresh, take } from '../src/logic/evolve';
import { CALM, fleeSpeed, nerveAfter, shyness, startles, TEMPERS, type Nerve } from '../src/logic/flee';
import { SIZES, swimSpeed } from '../src/logic/growth';

const temper = TEMPERS.reef;
const near = { gap: 1, size: 1, speed: 6.6, shy: 1, own: fresh() };

describe('small fish flee', () => {
  it.each(Object.entries(TEMPERS))('in the %s they are always slower than you, so every one can be caught', (_, t) => {
    expect(fleeSpeed({ fear: t.burst, tired: 0 }, t)).toBeLessThan(swimSpeed(fresh()) * 0.7);
  });
  it('darts, tires, rests, and only then can be frightened again', () => {
    let n: Nerve = nerveAfter(CALM, 0.1, true, temper);
    expect(n.fear).toBe(temper.burst);
    let darted = 0;
    let rested = 0;
    for (let t = 0; t < 10 && (n.fear > 0 || n.tired > 0); t += 0.05) {
      if (n.fear > 0) darted += 0.05;
      else rested += 0.05;
      // You stay close all the while.
      n = nerveAfter(n, 0.05, n.fear > 0 || n.tired > 0.05, temper);
    }
    expect(darted).toBeCloseTo(temper.burst, 0);
    expect(rested).toBeCloseTo(temper.breath, 0);
    expect(fleeSpeed({ fear: 0, tired: 1 }, temper)).toBe(0);
  });
  it('stays calm when you are far, and notices a fast fish sooner than a slow one', () => {
    expect(startles({ ...near }, temper)).toBe(true);
    expect(startles({ ...near, gap: 9 }, temper)).toBe(false);
    const gap = 2.7;
    expect([startles({ ...near, gap, speed: 6.6 }, temper), startles({ ...near, gap, speed: 0.5 }, temper)]).toEqual([true, false]);
  });
  it('never notices you before you are close, at any size', () => {
    for (const size of SIZES) expect(startles({ ...near, size, gap: 3 + size * 1.7 }, temper)).toBe(false);
  });
  it('is gentle in the first levels and full from level 10', () => {
    expect([1, 5, 10, 30].map((n) => shyness(n))).toEqual([0.37, 0.65, 1, 1]);
  });
  it('is braver while something chases you: one worry at a time', () => {
    expect(shyness(9, true)).toBeLessThan(shyness(9) / 2);
  });
  it('Leaf cloak lets you come closer, and with Lantern skin they are not afraid', () => {
    const gap = 3;
    expect(startles({ ...near, gap }, temper)).toBe(true);
    expect(startles({ ...near, gap, own: take(fresh(), 'cloak') }, temper)).toBe(false);
    expect(startles({ ...near, own: take(fresh(), 'glow') }, temper)).toBe(false);
  });
});
