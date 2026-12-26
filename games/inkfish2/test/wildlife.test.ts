import { describe, expect, it } from 'vitest';
import { floorBelow, makeField } from '../src/levels/field';
import { trackOf } from '../src/logic/crab';
import { canEat, sizeOf } from '../src/logic/growth';
import { fresh } from '../src/logic/evolve';
import { emptiest, mostCrowded, outOfSight } from '../src/party/larder';
import { MAPS, SIZES } from '../src/party/maps';
import { afterBite, CRAB_WORTH, FLYER_WORTH, FULL, GROW_AT, isMeal, ROUND, SAFE } from '../src/party/rules';
import { makeSea, preySizes, type Sea } from '../src/party/sea';
import { flyerSizes } from '../src/party/wildlife';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const MAP = MAPS[0]!;
const all = MAPS.map((m) => [m.name, m] as const);
const me = (sea: Sea, id = 1) => sea.view(0).swimmers.find((s) => s.id === id)!;

/** One player whom the test puts where it wants. */
function alone(points = 0) {
  const sea = makeSea(MAP, seeded(7));
  sea.join(1);
  let n = 0;
  const put = (x: number, y: number, seconds = 0.05): void => {
    for (let t = 0; t < seconds; t += 0.05) {
      sea.moved(1, { n: n++, life: me(sea).life, x, y, vx: 0, vy: 0, dir: 1, seen: 0 });
      sea.step(0.05);
    }
  };
  put(0, 4, SAFE + 0.1);
  sea.give(1, points);
  sea.news();
  return { sea, put };
}

describe('the size of the maps', () => {
  it('went up one step: 140, 190 and 260 wide', () => {
    for (const [id, wide] of [['small', 140], ['medium', 190], ['large', 260]] as const) for (const m of MAPS.filter((o) => o.size === id)) expect(m.world.right - m.world.left, m.name).toBe(wide);
    expect(SIZES.length).toBe(3);
  });
});

describe('the small fish', () => {
  it('start where there is most room, and count their own kind first', () => {
    const others = [{ x: 0, y: 0, size: 0.2 }, { x: 20, y: 0, size: 0.6 }];
    expect(emptiest([{ x: 1, y: 0 }, { x: 10, y: 0 }], 0.2, others)).toEqual({ x: 10, y: 0 });
    // As far from one of its kind as from another kind: the other kind is the better neighbour.
    expect(emptiest([{ x: -8, y: 0 }, { x: 28, y: 0 }], 0.2, others)).toEqual({ x: 28, y: 0 });
    expect(emptiest([], 0.2, others)).toBeUndefined();
  });
  it('are taken out of a crowd, not out of thin water or before your eyes', () => {
    const crowd = Array.from({ length: 6 }, (_, i) => ({ x: i, y: 0, size: 0.2 }));
    expect(mostCrowded([...crowd, { x: 60, y: 0, size: 0.2 }], () => true)!.x).toBeLessThan(6);
    expect(mostCrowded(crowd.slice(0, 3), () => true)).toBeUndefined();
    expect(mostCrowded(crowd, (f) => outOfSight(f, [{ x: 5, y: 2 }]))).toBeUndefined();
  });
  it.each(all)('are spread over all of %s for a whole round', (_n, map) => {
    const sea = makeSea(map, seeded(3));
    const { left, right, bottom } = map.world;
    const spots: [number, number][] = [];
    for (let x = left + 3; x < right - 3; x += 4) for (let y = bottom + 2; y < map.surface - 1; y += 3) if (sea.field.solid(x, y) > 1) spots.push([x, y]);
    const count = preySizes(map.size).length;
    let [bare, most, looks] = [0, 0, 0];
    for (let i = 1; i < ROUND * 20; i++) {
      sea.step(0.05);
      if (i % 200) continue;
      looks++;
      const { prey } = sea.view(0);
      const seen = spots.map(([x, y]) => prey.filter((f) => Math.abs(f.x - x) < 13 && Math.abs(f.y - y) < 8).length);
      bare += seen.filter((c) => c <= 1).length / seen.length;
      most += Math.max(...seen) / count;
    }
    expect(bare / looks, 'places with next to no fish').toBeLessThan(0.12);
    expect(most / looks, 'share of all fish on the fullest screen').toBeLessThan(0.3);
  });
  it('that are no bigger than you count, as they do on your screen', () => {
    const sizes = preySizes(MAP.size);
    const i = sizes.findIndex((s) => s > sizeOf(1) * 0.92 && s <= sizeOf(1));
    const { sea, put } = alone();
    const f = sea.view(0).prey[i]!;
    put(f.x, f.y);
    sea.claim(1, 'prey', i, f.turn);
    expect(me(sea).points).toBeGreaterThan(0);
    expect(isMeal(sizeOf(1) + 0.01, sizeOf(1))).toBe(false);
  });
});

describe.each(all)('crabs and flying animals on %s', (_n, map) => {
  const field = makeField(map);
  it('has crabs with room to walk, that look bigger while they pinch, and are all a meal in the end', () => {
    expect(map.crabs!.length).toBeGreaterThanOrEqual(7);
    for (const c of map.crabs!) {
      const { from, to } = trackOf((x, y) => floorBelow(field, x, y), field.solid, [c.x, c.y], c.size);
      expect(field.solid(c.x, c.y), `crab at ${c.x},${c.y} in rock`).toBeGreaterThan(0.3);
      expect(to - from, `walk of the crab at ${c.x},${c.y}`).toBeGreaterThan(4);
      expect(canEat(c.size, sizeOf(FULL), fresh())).toBe(true);
      for (let step = 1; step <= FULL; step++) if (!isMeal(c.size, sizeOf(step))) expect(c.size / sizeOf(step)).toBeGreaterThanOrEqual(1.15);
      for (const [x, y] of map.homes) expect(Math.hypot(x - c.x, y - c.y), `home ${x},${y} next to the crab at ${c.x},${c.y}`).toBeGreaterThan(2.5);
    }
  });
  it('has animals over the water for the smallest, all the time, and never in rock', () => {
    const sizes = flyerSizes(map);
    expect(sizes.length).toBeGreaterThanOrEqual(6);
    expect(sizes.filter((s) => isMeal(s, sizeOf(1))).length).toBeGreaterThanOrEqual(2);
    const sea = makeSea(map, seeded(3));
    for (let i = 0; i < 2400; i++) {
      sea.step(0.05);
      for (const f of sea.view(0).flyers!) {
        if (i % 20) continue;
        expect(f.y).toBeGreaterThan(map.surface + 1);
        expect(f.x).toBeGreaterThan(map.world.left);
        expect(f.x).toBeLessThan(map.world.right);
        expect(field.solid(f.x, f.y)).toBeGreaterThan(0.5);
      }
    }
  });
});

describe('eating them', () => {
  it('a flying animal pays its worth once, and is back later', () => {
    const { sea, put } = alone();
    const i = flyerSizes(MAP).findIndex((s) => isMeal(s, sizeOf(1)));
    const f = sea.view(0).flyers![i]!;
    const { turn } = f;
    put(f.x, f.y);
    sea.claim(1, 'flyer', i, turn);
    sea.claim(1, 'flyer', i, turn);
    expect(me(sea).points).toBe(FLYER_WORTH);
    expect(sea.news()).toContainEqual({ k: 'ate', by: 1, what: 'flyer', i, turn });
    expect(sea.view(0).flyers![i]!.away).toBe(true);
    put(f.x > 0 ? -50 : 50, 4, 13);
    expect(sea.view(0).flyers![i]!.away).toBe(false);
  });
  it('one that is too big or too far does not count', () => {
    const { sea, put } = alone();
    const big = flyerSizes(MAP).findIndex((s) => !isMeal(s, sizeOf(1)));
    const f = sea.view(0).flyers![big]!;
    put(f.x, f.y);
    sea.claim(1, 'flyer', big, f.turn);
    const far = sea.view(0).crabs!.findIndex((c) => Math.abs(c.x - f.x) > 12);
    sea.claim(1, 'crab', far, 0);
    sea.claim(1, 'crab', 99, 0);
    expect(me(sea).points).toBe(0);
  });
  it('a small crab hides from you, and pays when you get it', () => {
    const { sea, put } = alone();
    const i = MAP.crabs!.findIndex((c) => isMeal(c.size, sizeOf(1)));
    const c = sea.view(0).crabs![i]!;
    put(c.x, c.y + 1.6, 0.3);
    expect(sea.view(0).crabs![i]!.mood).toBe('hide');
    sea.claim(1, 'crab', i, 0);
    expect(me(sea).points).toBe(CRAB_WORTH);
    expect(sea.view(0).crabs![i]!.away).toBe(true);
  });
  it('a big crab warns, then pinches: a size smaller, still there, no life lost, and safe for a moment', () => {
    const { sea, put } = alone(GROW_AT[2]);
    const i = MAP.crabs!.findIndex((c) => c.size === 1.16);
    const c = sea.view(0).crabs![i]!;
    const at = [c.x, c.y + 2] as const;
    put(...at, 0.2);
    expect(sea.view(0).crabs![i]!.mood).toBe('threat');
    expect(sea.news()).toEqual([]);
    put(...at, 1);
    expect(sea.news()).toContainEqual({ k: 'pinch', id: 1, i });
    expect(me(sea)).toMatchObject({ points: afterBite(GROW_AT[2]), life: 0, safe: true, x: at[0] });
    put(...at, 1);
    expect(sea.news().filter((m) => m.k === 'pinch')).toEqual([]);
  });
});
