/**
 * Construction, part A (docs/inkroad-build.md "Construction"): recipes, sites, deliveries and earned progress. Every
 * new lot of a growing city is built: its stock comes by lorry, its crew turns stock into progress, and a site whose
 * lorries cannot get through slips.
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { PORT_WORKS } from '../src/city/defs/saffronMap';
import { planner } from '../src/city/bots/planner';
import { RECIPES, totalLoads } from '../src/city/build/recipes';
import { drawnLorries, LOADS_PER_LORRY } from '../src/city/build/scales';
import { midday, work, workSeconds, type SiteState } from '../src/city/build/site';
import { handleSeconds } from '../src/city/build/cargo';
import { overLot, yardOf } from '../src/city/build/yard';
import { clockAt } from '../src/city/clock';
import { setRoad } from '../src/sim/network';
import { commitNetwork } from '../src/city/network';
import type { CityView, Face } from '../src/sim/types';
import { inner } from './city-helpers';

const NONE = { concrete: 0, steel: 0, blocks: 0, aggregate: 0, cement: 0, cabins: 0, asphalt: 0 };
const siteOf = (stock: typeof NONE, crew = 15): SiteState =>
  ({ lot: 1, recipe: RECIPES.villa, toLevel: 1, started: 0, target: 0, progress: 0, stock: { ...stock }, brought: { ...NONE }, crew, starved: 0, late: 0 });

/** Whole seasons with nobody building. */
function seasons(city: CityView, n: number): void {
  for (let k = 0; k < n; k++) {
    while (city.phase !== 'day') city.apply({ t: 'next' });
    while (city.phase === 'day') city.advance(20);
  }
}
const toDawn = (city: CityView): void => { while (city.phase !== 'day') city.apply({ t: 'next' }); };
const camp = (city: CityView) => city.lots.find((l) => l.need === 'camp');

describe('recipes and the two scales', () => {
  it('give sane loads: a mall about 50 times a villa, the port the biggest crew, five real loads a drawn lorry', () => {
    const villa = totalLoads(RECIPES.villa), mall = totalLoads(RECIPES.mall);
    expect(villa).toBeGreaterThan(40);
    expect(villa).toBeLessThan(70);
    expect(mall / villa).toBeGreaterThan(30);
    expect(mall / villa).toBeLessThan(100);
    expect(Math.max(...Object.values(RECIPES).map((r) => r.crew.peak))).toBe(RECIPES.mall.crew.peak);
    expect(RECIPES.port.crew.avg).toBeGreaterThan(RECIPES.hotel.crew.avg);
    expect(drawnLorries(LOADS_PER_LORRY * 3 + 1)).toBe(4);
  });
});

describe('a site\'s work', () => {
  it('makes no progress without stock, and uses its stock up as it goes', () => {
    const empty = siteOf(NONE);
    expect(work(empty, 30)).toBe(0);
    expect(empty.progress).toBe(0);
    const stocked = siteOf({ ...NONE, cabins: 2, aggregate: 500, concrete: 160, steel: 16 });
    expect(work(stocked, 5)).toBeGreaterThan(0);
    expect(stocked.stock.aggregate).toBeLessThan(500);
  });

  it('the midday break holds in summer and pours are exempt', () => {
    const city = createCity(SAFFRON, 1);
    const c = inner(city);
    const at = clockAt(13, 'work');
    const spring = { ...c, season: 0 }, summer = { ...c, season: 1 };
    expect(midday(spring, at)).toBe(false);
    expect(midday(summer, at)).toBe(true);
    expect(workSeconds(summer, at, at + 2)).toBe(0);
    expect(workSeconds(spring, at, at + 2)).toBeGreaterThan(0);
    expect(handleSeconds(summer, 'lift', at)).toBeGreaterThan(handleSeconds(spring, 'lift', at) + 3);
    expect(handleSeconds(summer, 'pour', at)).toBeCloseTo(handleSeconds(spring, 'pour', at), 5);
  });
});

describe('the yard', () => {
  it('lies beside the lot at its street edge for every side: its stands parallel to the front, never over the picture', () => {
    for (const face of ['n', 's', 'e', 'w'] as Face[]) {
      const lot = { id: 1, gx: 10, gy: 10, w: 4, h: 2, face };
      const y = yardOf(lot, 2500);
      expect(y.stands.length).toBeGreaterThan(0);
      for (const s of y.stands) expect(overLot(lot, s.at)).toBe(false);
      expect(overLot(lot, y.dropOff)).toBe(false);
      expect(y.crane).toBeDefined();
    }
  });

  it('every port lorry stands at the works yard beside the port, never over it, handled in game time', () => {
    const city = createCity(SAFFRON, 1);
    const c = inner(city);
    toDawn(city);
    const port = city.lots.find((l) => l.name === PORT_WORKS.name)!;
    let stood = 0;
    while (city.phase === 'day' && city.clock < 90) {
      city.advance(1);
      for (const m of c.sand?.movers ?? []) if (m.cargo !== undefined && m.phase === 'site') { stood += 1; expect(overLot(port, { x: m.x, y: m.y })).toBe(false); }
    }
    expect(stood).toBeGreaterThan(0);
    const handled = (c.build?.today ?? []).filter((x) => x.drawn && x.state === 'done');
    expect(handled.length).toBeGreaterThan(0);
    for (const x of handled) expect(x.doneAt! - x.handledFrom!).toBeGreaterThan(0.5);
  }, 120_000);
});

describe('sites on the roads', () => {
  it('the camp gets its deliveries, its handlers add stock, and it opens on time when its roads are clear', () => {
    const city = createCity(SAFFRON, 1);
    seasons(city, 1);
    toDawn(city);
    const lot = camp(city)!;
    expect(lot.level).toBe(0);
    const c = inner(city);
    while (city.phase === 'day') city.advance(20);
    const mine = (c.build?.today ?? []).filter((x) => x.site === lot.id && x.load.kind !== 'crew');
    expect(mine.length).toBeGreaterThan(10);
    expect(mine.every((x) => x.state === 'done' && x.doneAt! > x.handledFrom!)).toBe(true);
    toDawn(city);
    expect(camp(city)!.level).toBe(1);
    expect(camp(city)!.why).toMatch(/built in \d+ months/);
  }, 120_000);

  it('slips when its lorries are blocked (the capital road closed)', () => {
    const city = createCity(SAFFRON, 1);
    seasons(city, 1);
    toDawn(city);
    const c = inner(city);
    const road = c.net.roads[0]!;
    commitNetwork(c, setRoad(c.net, road.id, { works: 6, worksEnd: 1e9, nightWorks: false }));
    while (city.phase === 'day') city.advance(20);
    const s = (city.sites ?? []).find((x) => x.lot === camp(city)!.id)!;
    expect(s.progress).toBeLessThan(0.5);
    expect(s.late).toBeGreaterThan(0);
    toDawn(city);
    expect(camp(city)!.level).toBe(0);
  }, 120_000);
});

describe('the port', () => {
  it('opens at the end of year 1 with the bots\' streets', () => {
    const city = createCity(SAFFRON, 1);
    while (city.year === 1 && city.phase !== 'replaced') {
      if (city.phase === 'yearStart') { planner.act(city, 'yearStart', 0); city.apply({ t: 'next' }); continue; }
      if (city.phase === 'yearEnd') { planner.act(city, 'yearEnd', 0); city.apply({ t: 'next' }); continue; }
      if (city.phase !== 'day') { planner.act(city, 'review', 0); city.apply({ t: 'next' }); continue; }
      planner.act(city, 'dawn', 0);
      let noon = false, evening = false;
      while (city.phase === 'day') {
        city.advance(5);
        if (!noon && city.phase === 'day' && city.clock >= 45) { noon = true; planner.act(city, 'noon', 0); }
        if (!evening && city.phase === 'day' && city.clock >= 100) { evening = true; planner.act(city, 'evening', 0); }
      }
    }
    toDawn(city);
    const port = city.lots.find((l) => l.name === PORT_WORKS.name)!;
    expect(city.year).toBe(2);
    expect(port.look).toBeUndefined();
    expect(port.why).toMatch(/built in \d+ months/);
  }, 600_000);
});

describe('the port with only the port road', () => {
  // A new player's first year: one straight street from the highway's end to the port gate, and nothing else.
  const PORT_ROAD = [{ gx: 16, gy: 11 }, { gx: 42, gy: 11 }];

  it.each([1, 2, 3])('with only the port road, the port opens at year 2\'s dawn and nothing jams (seed %i)', (seed) => {
    const city = createCity(SAFFRON, seed);
    toDawn(city);
    expect(city.apply({ t: 'road', cells: PORT_ROAD, type: 'street' }).ok).toBe(true);
    const c = inner(city);
    while (city.year === 1 && city.phase !== 'replaced') {
      if (city.phase !== 'day') { city.apply({ t: 'next' }); continue; }
      while (city.phase === 'day') city.advance(20);
      // Every lorry and bus drove back to the highway: nothing stands on the sand at night.
      expect((c.sand?.movers ?? []).map((m) => `${m.kind} ${m.phase}`), `night of Y${city.year}S${city.season}`).toEqual([]);
    }
    toDawn(city);
    const port = city.lots.find((l) => l.name === PORT_WORKS.name)!;
    expect(city.year).toBe(2);
    expect(port.look).toBeUndefined();
    expect(port.why).toMatch(/built in \d+ months/);
  }, 900_000);
});
