import { describe, expect, it } from 'vitest';
import { CHAPTER_4 } from '../content/chapter4';
import { floorBelow, makeField } from '../src/levels/field';
import { fresh, POOLS } from '../src/logic/evolve';
import { breaks, force } from '../src/logic/growth';
import { BORED, ROUSE, SLEEPING, stepStatue, wakesAt, type Statue } from '../src/logic/statue';

const own = fresh();
const DT = 1 / 30;
const run = (s: Statue, seconds: number, at: { gap: number; seen?: boolean; home?: boolean }): Statue =>
  Array.from({ length: Math.ceil(seconds / DT) }).reduce<Statue>((q) => stepStatue(q, DT, { seen: true, home: true, own, ...at }), s);

describe('a stone hunter', () => {
  it('sleeps until you come close in plain sight', () => {
    expect(run(SLEEPING, 20, { gap: wakesAt(own) + 0.1 })).toBe(SLEEPING);
    expect(run(SLEEPING, 20, { gap: 1, seen: false })).toBe(SLEEPING);
    expect(run(SLEEPING, DT, { gap: 1 }).mood).toBe('rouse');
  });
  it('warns you for a good second before it hunts', () => {
    expect(ROUSE).toBeGreaterThanOrEqual(1);
    expect(run(SLEEPING, ROUSE * 0.8, { gap: 1 }).mood).toBe('rouse');
    expect(run(SLEEPING, ROUSE + 0.2, { gap: 1 }).mood).toBe('awake');
  });
  it('goes back to sleep, but only at home', () => {
    const awake = run(SLEEPING, ROUSE + 0.2, { gap: 1 });
    expect(run(awake, BORED + 2, { gap: 40, home: false }).mood).toBe('awake');
    expect(run(awake, BORED + 0.2, { gap: 40 }).mood).toBe('asleep');
  });
  it('hears quiet fins much later', () => expect(wakesAt({ ...own, hush: 1 })).toBeLessThan(wakesAt(own) / 2));
});

describe('a secret of the city', () => {
  const level = CHAPTER_4[0]!;
  const middle = ([a, b, c, d]: readonly [number, number, number, number]): [number, number] => [(a + c) / 2, (b + d) / 2];
  it('is rock until it opens, and opens once', () => {
    const f = makeField(level);
    for (const [i, s] of level.secrets!.entries()) {
      const at = middle(s.halls![0]!);
      expect(f.secretAt(...at)).toBe(i);
      expect(f.solid(...at)).toBeLessThan(0);
      expect(f.open(i)).toBeDefined();
      expect(f.solid(...at)).toBeGreaterThan(1);
      expect(f.open(i)).toBeUndefined();
    }
    expect(f.open(99)).toBeUndefined();
    expect(f.secretAt(...level.start)).toBe(-1);
  });
  it('ends up the same as a level where it was always open', () => {
    const [a, b] = [makeField(level), makeField(level, true)];
    level.secrets!.forEach((_, i) => a.open(i));
    for (const s of level.secrets!) {
      const [x, y] = middle(s.halls![0]!);
      expect(floorBelow(a, x, y)).toBeCloseTo(floorBelow(b, x, y), 0);
    }
  });
});

describe('the cards of the Gildfin', () => {
  it('are its own, and stone brow breaks crystal a size sooner', () => {
    expect(POOLS.gildfin.length).toBeGreaterThanOrEqual(6);
    expect(force({ ...own, ram: 1 })).toBe(1);
    expect(breaks({ need: 3 }, 2, own)).toBe(false);
    expect(breaks({ need: 3 }, 2, { ...own, ram: 1 })).toBe(true);
  });
});
