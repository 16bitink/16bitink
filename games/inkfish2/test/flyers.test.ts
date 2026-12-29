import { describe, expect, it } from 'vitest';
import { BIOMES, picturesOf } from '../src/engine/biomes';
import type { Point } from '../src/levels/types';
import { fresh } from '../src/logic/evolve';
import { flyerSize, hopsFor, nearestOpen } from '../src/logic/flyer';
import { canEat, LOOKS_BIGGER, sizeOf } from '../src/logic/growth';
import { CRUISE, inReach, isOpen, LOCKED, raiderAt, raiderSize, REST, stepRaider, strikeAt, TAKES, WARN, type Raider, type RaiderKind, type RaiderSense } from '../src/logic/raider';

const KINDS: readonly RaiderKind[] = ['plunge', 'swoop', 'skim'];
const S = 6.5;
const sense = (more: Partial<RaiderSense> = {}): RaiderSense => ({ prey: undefined, surface: S, from: -14, to: 14, open: () => true, ...more });
const run = (r: Raider, sec: number, s: RaiderSense, kind: RaiderKind): Raider => Array.from({ length: Math.round(sec * 60) }).reduce<Raider>((q) => stepRaider(q, 1 / 60, s, kind), r);

describe('gentle flyers', () => {
  it('always leaves two of three small enough to eat, from the smallest size on', () => {
    for (const full of [3, 4, 5]) for (let step = 1; step <= full; step++) {
      expect(canEat(flyerSize(0, step, full), sizeOf(step), fresh())).toBe(true);
      expect(canEat(flyerSize(1, step, full), sizeOf(step), fresh())).toBe(true);
    }
  });
  it('makes the third a meal one growth later, and at full size right away', () => {
    expect(canEat(flyerSize(2, 1, 4), sizeOf(1), fresh())).toBe(false);
    expect(flyerSize(2, 1, 4)).toBeGreaterThan(sizeOf(1) * 1.2);
    expect(canEat(flyerSize(2, 1, 4), sizeOf(2), fresh())).toBe(true);
    expect(canEat(flyerSize(2, 4, 4), sizeOf(4), fresh())).toBe(true);
  });
});

describe('where to leap for them', () => {
  const always = (): boolean => true;
  it('is right under the nearest low one, not at a spring', () => {
    const all = [{ x: 31, y: S + 2 }, { x: 9, y: S + 3 }, { x: 1, y: S + 6 }];
    expect(hopsFor(all, 0, S, [-20], always)).toEqual([{ x: 8, aim: [9, S + 3] }, { x: 32, aim: [31, S + 2] }]);
  });
  it('is not under rock or thick ice', () => {
    expect(hopsFor([{ x: 9, y: S + 3 }, { x: 31, y: S + 2 }], 0, S, [], (x) => x > 20).map((h) => h.x)).toEqual([32]);
  });
  it('is a spring only when all of them are too high, and still points at the animal', () => {
    expect(hopsFor([{ x: 9, y: S + 6 }], 0, S, [-20, 14], always)).toEqual([{ x: 14, aim: [9, S + 6] }]);
    expect(hopsFor([], 0, S, [-20], always)).toEqual([]);
  });
});

describe('a place in the sky', () => {
  it('is found on either side of rock', () => {
    expect(nearestOpen(0, -10, 10, (x) => x > 3)).toBe(4);
    expect(nearestOpen(0, -10, 10, (x) => x < -2 || x > 6)).toBe(-3);
    expect(nearestOpen(0, -10, 10, () => true)).toBe(0);
    expect(nearestOpen(2, -10, 10, () => false)).toBe(2);
  });
});

describe('animals over each sea', () => {
  it('are different in every chapter, and hunt in a different way', () => {
    const all = Object.values(BIOMES);
    for (const what of ['picture', 'name'] as const) expect(new Set(all.flatMap((b) => [b.flyer[what], b.raider[what]])).size).toBe(8);
    expect(new Set(all.map((b) => b.raider.kind)).size).toBe(4);
  });
  it('load with their own chapter', () => {
    // The Warm Deep lies under solid rock: no sky, nothing that flies.
    for (const [name, b] of Object.entries(BIOMES)) if (name !== 'heart') expect(picturesOf(name as keyof typeof BIOMES)).toEqual(expect.arrayContaining([b.flyer.picture, b.raider.picture]));
  });
});

describe('hunters of the air', () => {
  it('look clearly bigger while they can bite, and are a meal at full size', () => {
    for (const full of [3, 4, 5]) {
      expect(canEat(raiderSize(full), sizeOf(full), fresh())).toBe(true);
      for (let step = 1; step < full; step++) expect(raiderSize(full) / sizeOf(step)).toBeGreaterThanOrEqual(Math.max(...Object.values(LOOKS_BIGGER)));
    }
  });
  it.each(KINDS)('%s: goes from the sky through the marked spot and back to the sky', (kind) => {
    const spot: Point = [3, S - TAKES[kind].deep * 0.8];
    const way = Array.from({ length: 101 }, (_, i) => strikeAt(kind, spot, 1, S, i / 100));
    expect(way[0]![1]).toBeCloseTo(S + CRUISE);
    expect(way[100]![1]).toBeCloseTo(S + CRUISE);
    expect(Math.min(...way.map(([x, y]) => Math.hypot(x - spot[0], y - spot[1])))).toBeLessThan(1);
  });
  it.each(KINDS)('%s: never reaches deep water', (kind) => {
    expect(inReach(kind, 0, -3.2)).toBe(false);
    for (let i = 0; i <= 100; i++) expect(strikeAt(kind, [0, S - TAKES[kind].deep], 1, S, i / 100)[1]).toBeGreaterThanOrEqual(S - TAKES[kind].deep - 1e-9);
  });
  it('only the swooper takes a leaper high in the air', () => {
    expect(KINDS.filter((k) => inReach(k, 0, 3))).toEqual(['swoop']);
    expect(inReach('swoop', 20, 0)).toBe(false);
  });
  it.each(KINDS)('%s: warns first, follows you, then holds the spot, strikes, and rests', (kind) => {
    const ready = { ...raiderAt(-4, S), left: 0 };
    let r = stepRaider(ready, 1 / 60, sense({ prey: [0, S] }), kind);
    expect(r.mood).toBe('warn');
    r = run(r, WARN - LOCKED - 0.1, sense({ prey: [2, S] }), kind);
    expect(r.spot).toEqual([2, S]);
    r = run(r, LOCKED, sense({ prey: [6, S] }), kind);
    expect(r).toMatchObject({ mood: 'warn' });
    expect(r.spot![0]).toBeLessThan(7);
    const held = r.spot;
    r = run(r, 0.2, sense({ prey: [-8, S] }), kind);
    expect(r).toMatchObject({ mood: 'strike', spot: held });
    r = run(r, 2.1, sense({ prey: [0, S] }), kind);
    expect(r.mood).toBe('cruise');
    expect(r.left).toBeGreaterThan(REST - 1);
    expect(run(r, 1, sense({ prey: [0, S] }), kind).mood).toBe('cruise');
  });
  it('does not strike through rock, and tries the other side first', () => {
    const wall = (x: number): boolean => x > -3;
    expect(isOpen('swoop', [0, S], 1, { surface: S, open: wall })).toBe(false);
    expect(stepRaider({ ...raiderAt(-2, S), left: 0 }, 1 / 60, sense({ prey: [0, S], open: wall }), 'swoop').mood).toBe('cruise');
    expect(stepRaider({ ...raiderAt(-2, S), left: 0 }, 1 / 60, sense({ prey: [0, S], open: wall }), 'plunge').mood).toBe('warn');
  });
  it('keeps to its stretch of sky and turns at rock', () => {
    let r = raiderAt(0, S);
    for (let i = 0; i < 60 * 40; i++) {
      r = stepRaider(r, 1 / 60, sense({ open: (x) => x < 8 }), 'skim');
      expect(r.x).toBeGreaterThan(-15);
      expect(r.x).toBeLessThan(8);
    }
  });
});
