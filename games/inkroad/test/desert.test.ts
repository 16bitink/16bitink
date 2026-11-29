/**
 * Saffron Bay grows on the player's streets (docs/inkroad-design.md, docs/inkroad-build.md "Saffron Bay grows on your
 * streets"): the desert start, tracks in the sand, the track as a street, growth beside streets, the Council's sites,
 * the road reserve, and saves.
 */
import { describe, expect, it } from 'vitest';
import { createCity, REBUILT } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { SAFFRON_SURVEY } from '../src/city/defs/saffronSurvey';
import { BUS_LINE, CAPITAL_GATE, DELIVERY_SPOT, PORT_GATE, PORT_WORKS, WORKS_JUNCTION } from '../src/city/defs/saffronMap';
import { freeOf, trackNear, traceTrack, trackStreet } from '../src/city/desert/trackLine';
import { lotRect, vertexInBlock } from '../src/city/geometry';
import { headMeetsBox, roadMeetsBox } from '../src/city/validateRoadRoom';
import { footprintOf, markOnRoad } from '../src/city/desert/trackFoot';
import { portStreetIdea } from '../src/city/bots/growthStreets';
import type { Cell, CityView, Lot } from '../src/sim/types';
import { buildStreets, SAFFRON_STREETS } from './saffronStreets';
import { SAFFRON_GROWTH } from '../src/city/defs/saffronGrowth';
import { chainYear, homeResidents, visitorsOf } from '../src/city/desert/people';
import { lanesPerLink } from '../src/sim/roadGeom';
import { inner } from './city-helpers';
import { beachStrip } from '../src/city/desert/grow';

const PORT_ROAD: readonly Cell[] = [{ gx: 16, gy: 11 }, { gx: 42, gy: 11 }];
/** The port's own street, the player's second: straight north from the works' junction to two cells short of the terminal's gate (its turning head keeps off the terminal). */
const PORT_STREET: readonly Cell[] = [{ gx: WORKS_JUNCTION[0], gy: WORKS_JUNCTION[1] }, { gx: PORT_GATE[0], gy: PORT_GATE[1] + 2 }];

/** The first street and the port's street (what the purse lacks for the second is lent: these tests are about growth). */
function portStreets(city: CityView): boolean {
  if (!city.apply({ t: 'road', cells: PORT_ROAD, type: 'street', over: true }).ok) return false;
  const q = city.quote({ t: 'road', cells: PORT_STREET, type: 'street', over: true });
  if (!q.ok && /^Too dear/.test(q.why ?? '')) inner(city).money += q.cost - city.money + 1;
  return city.apply({ t: 'road', cells: PORT_STREET, type: 'street', over: true }).ok;
}

/** Whole days with nobody building (or with the scripted streets). */
function seasons(city: CityView, n: number, streets = false): void {
  for (let k = 0; k < n; k++) {
    while (city.phase !== 'day') { if (streets) buildStreets(city); city.apply({ t: 'next' }); }
    if (streets) buildStreets(city);
    while (city.phase === 'day') city.advance(20);
  }
}

const open = (city: CityView): readonly Lot[] => city.lots.filter((l) => l.level > 0);
/** Open, or being built (every new lot starts as a site: src/city/build). */
const placed = (city: CityView): readonly Lot[] => city.lots.filter((l) => l.level > 0 || (city.sites ?? []).some((s) => s.lot === l.id));
const fingerprint = (city: CityView): string => city.lots.map((l) => `${l.name}@${l.gx},${l.gy},${l.w}x${l.h},${l.face ?? ''}:${l.level}`).join(';');

describe('the desert start', () => {
  it('has only the port under construction, its works yard on the sand and the highway from the capital', () => {
    const city = createCity(SAFFRON, 1);
    expect(city.lots.map((l) => [l.name, l.kind, l.look])).toEqual([[PORT_WORKS.name, 'port', 'portworks'], [BUS_LINE.name, 'square', 'worksyard'], [DELIVERY_SPOT.name, 'square', 'worksyard']]);
    // Only the capital's link road (the later gates' stubs open in their years): no fixed road leads to the port, and
    // nothing is paved north of the highway's row (the owner, November 29: the player builds the port's street).
    expect(city.roads).toHaveLength(1);
    expect(city.roads[0]!).toMatchObject({ type: 'avenue', fixed: true });
    for (const r of city.roads) expect(r.fixed).toBe(true);
    expect(city.roads.flatMap((r) => r.cells).filter((q) => q.gy < WORKS_JUNCTION[1])).toEqual([]);
    expect(city.junctions.filter((j) => j.gate).map((j) => j.gate)).toEqual([CAPITAL_GATE.id]);
    expect(city.tools).toContain('reserve');
  });
});

describe('driving on sand', () => {
  it('the works come in by the highway and cross the sand to the port, and their wheels wear a track', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    let most = 0;
    while (city.clock < 60) { city.advance(1); most = Math.max(most, city.sandCars?.length ?? 0); }
    expect(most).toBeGreaterThan(3);
    for (const v of city.sandCars ?? []) expect(['bus', 'truck']).toContain(v.kind);
    expect(city.tracks!.length).toBeGreaterThan(10);
    // The track runs from the highway's end along row 11 to the works' junction, over open sand only (the lorries
    // reach the delivery spot's east end, x 41, by the second hour: the wear is still short of 35 at clock 40).
    const xs = city.tracks!.map((t) => t.gx);
    expect(Math.min(...xs)).toBeLessThan(20);
    expect(Math.max(...xs)).toBeGreaterThan(34);
    for (const t of city.tracks!) expect(city.def.map[t.gy]![t.gx]).toBe('.');
  });

  it('a track fades when nobody drives it any more, and a street over it paves it', () => {
    const city = createCity(SAFFRON, 1);
    seasons(city, 1);
    const before = city.tracks!.length;
    expect(before).toBeGreaterThan(10);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    expect(city.apply({ t: 'road', cells: PORT_ROAD, type: 'street', over: true }).ok).toBe(true);
    const under = city.tracks!.filter((t) => city.roads.some((r) => r.cells.some((c) => c.gx === t.gx && c.gy === t.gy)));
    expect(under).toEqual([]);
  });
});

describe('a street on a track', () => {
  it('starting a street on a visible track offers the track straightened: straight runs and one gentle bend', () => {
    const city = createCity(SAFFRON, 1);
    seasons(city, 2);
    const mid = [...city.tracks!].sort((a, b) => (a.gx - 28) ** 2 + (a.gy - 7) ** 2 - ((b.gx - 28) ** 2 + (b.gy - 7) ** 2))[0]!;
    const roads = new Set(city.roads.flatMap((r) => r.cells.map((c) => `${c.gx},${c.gy}`)));
    const line = trackStreet(city.tracks, { gx: mid.gx, gy: mid.gy }, roads, freeOf(city.lots))!;
    expect(line).not.toBeNull();
    // It joins the highway's end and every step is straight or 45 degrees, with at most one change of direction.
    expect([line[0], line[line.length - 1]]).toContainEqual({ gx: 16, gy: 11 });
    const steps = line.slice(1).map((c, i) => `${c.gx - line[i]!.gx},${c.gy - line[i]!.gy}`);
    expect(new Set(steps).size).toBeLessThanOrEqual(2);
    expect(steps.every((s) => ['1,0', '-1,0', '0,1', '0,-1', '1,1', '1,-1', '-1,1', '-1,-1'].includes(s))).toBe(true);
    // Close to the track it was drawn from all the way, and on to the port's gate.
    const traced = traceTrack(city.tracks!, trackNear(city.tracks!, { gx: mid.gx, gy: mid.gy })!);
    for (const t of traced) expect(Math.min(...line.map((c) => Math.hypot(c.gx - t.gx, c.gy - t.gy)))).toBeLessThan(5);
    expect(city.quote({ t: 'road', cells: line, type: 'street', over: true }).ok).toBe(true);
  });
});

describe('the city grows on your streets', () => {
  it('blocks rise only beside streets, facing them with a driveway, never on reserve, beach or a road\'s room', () => {
    const city = createCity(SAFFRON, 3);
    city.apply({ t: 'next' });
    const reserve: Cell[] = [];
    for (let x = 22; x <= 30; x++) for (let y = 14; y <= 17; y++) reserve.push({ gx: x, gy: y });
    expect(city.apply({ t: 'reserve', cells: reserve, on: true }).ok).toBe(true);
    seasons(city, 6, true);
    const grown = placed(city).filter((l) => l.face && !l.sand);
    expect(grown.filter((l) => l.kind === 'home').length).toBeGreaterThan(2);
    for (const l of grown) {
      for (let y = l.gy; y <= l.gy + l.h; y++) for (let x = l.gx; x <= l.gx + l.w; x++) {
        expect('.h').toContain(city.def.map[y]![x]);
        expect(city.reserve!.has(`${x},${y}`)).toBe(false);
      }
      for (const r of city.roads) {
        expect(r.cells.some((c) => vertexInBlock(l, c))).toBe(false);
        expect(roadMeetsBox(lotRect(l), r.line, r)).toBe(false);
      }
      expect(l.access).not.toBeNull();
    }
  });

  it('the same streets and seed give the same city; other streets give another', () => {
    const a = createCity(SAFFRON, 5), b = createCity(SAFFRON, 5);
    seasons(a, 4, true);
    seasons(b, 4, true);
    expect(fingerprint(a)).toBe(fingerprint(b));
    const other = createCity(SAFFRON, 5);
    other.apply({ t: 'next' });
    other.apply({ t: 'road', cells: [{ gx: 16, gy: 11 }, { gx: 24, gy: 11 }, { gx: 24, gy: 17 }], type: 'street', over: true });
    seasons(other, 4);
    expect(fingerprint(other)).not.toBe(fingerprint(a));
  }, 90_000);

  it('every block that opened says why', () => {
    const city = createCity(SAFFRON, 2);
    seasons(city, 6, true);
    const grown = city.lots.filter((l) => l.id >= SAFFRON.lots.length && l.level > 0);
    expect(grown.length).toBeGreaterThan(5);
    for (const l of grown) expect(l.why).toMatch(/^Opened because|^The port opened/);
    expect(city.lots.find((l) => l.need === 'karak')?.why).toMatch(/workers pass the site gate every morning/);
  }, 120_000);

  it('no chain block or van stands on the beach-parking strip, the Council reserve row or the beach', () => {
    const city = createCity(SAFFRON, 4);
    seasons(city, 4, true);
    const kept = new Set(beachStrip(inner(city), SAFFRON_GROWTH));
    const chain = city.lots.filter((l) => l.need);
    expect(chain.some((l) => l.need === 'karak')).toBe(true);
    for (const l of chain) for (let gy = l.gy; gy <= l.gy + l.h; gy++) for (let gx = l.gx; gx <= l.gx + l.w; gx++) {
      expect(kept.has(`${gx},${gy}`), `${l.need} at ${gx},${gy}`).toBe(false);
      expect(city.def.map[gy]?.[gx], `${l.need} at ${gx},${gy}`).not.toBe('b');
    }
    // The van parks by the port's gate, on the sand south of the highway's row.
    expect(chain.find((l) => l.need === 'karak')!.gy).toBeGreaterThan(CAPITAL_GATE.cell[1]);
  }, 120_000);

  it('the karak van comes first, then the petrol station takes its place once the port road is built', () => {
    const city = createCity(SAFFRON, 4);
    seasons(city, 2);
    expect(open(city).some((l) => l.need === 'karak')).toBe(true);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    expect(portStreets(city)).toBe(true);
    // The station is built first; the van keeps serving until it opens (design: chain steps become sites).
    let both = false;
    for (let k = 0; k < 4 && !open(city).some((l) => l.need === 'petrol'); k++) {
      seasons(city, 1);
      both ||= placed(city).some((l) => l.need === 'petrol' && l.level === 0) && open(city).some((l) => l.need === 'karak');
    }
    expect(both).toBe(true);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    const petrol = open(city).find((l) => l.need === 'petrol');
    expect(petrol).toMatchObject({ kind: 'fuel', level: 2 });
    expect(petrol!.why).toMatch(/built in (1 month|\d+ months)/);
    expect(petrol!.access).not.toBeNull();
    expect(open(city).some((l) => l.need === 'karak')).toBe(false);
  });
});

describe('the Council\'s landmarks', () => {
  it('are announced a year ahead on a drawn site, refuse a road by name, and open in their year', () => {
    const city = createCity(SAFFRON, 6);
    seasons(city, 2, true);
    const market = city.lots.find((l) => l.need === 'souk')!;
    expect(market).toMatchObject({ kind: 'market', level: 0, opensYear: 2, builder: 'council' });
    const across = { t: 'road' as const, cells: [{ gx: market.gx + 2, gy: market.gy + 1 }, { gx: market.gx + 2, gy: market.gy + market.h + 3 }], type: 'street' as const, over: true };
    expect(city.quote(across).why).toMatch(/Pepper Market opens here in year 2/);
    seasons(city, 3, true);
    expect(city.year).toBe(2);
    expect(city.lots.find((l) => l.need === 'souk')).toMatchObject({ level: 1 });
    // The port opens when its works are done (src/city/build); test/construction.test.ts plays it with the bots' streets.
    // With the port road (to the works' junction, x 42), the port's street and the scripted streets the works finish within that first year,
    // and the port opens at the next dawn.
    while (city.phase !== 'day') city.apply({ t: 'next' });
    const port = city.lots.find((l) => l.name === PORT_WORKS.name)!;
    expect(port.look === undefined || (city.sites ?? []).some((s) => s.lot === port.id)).toBe(true);
  });
});

describe('the port, its camp and its yard (the owner, November 29)', () => {
  it('the camp stands across the first street from the port\'s gate, on its axis, its gate facing it; the track is one straight line', () => {
    const city = createCity(SAFFRON, 1);
    // About 400 crews ride in daily from the second season (design chain step 1a): the camp opens the dawn after.
    seasons(city, 2);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    const port = city.lots.find((l) => l.name === PORT_WORKS.name)!;
    const camp = city.lots.find((l) => l.need === 'camp')!;
    // Across the highway's row from the works' junction (42, 11), on the open sand past the reserve band: the yard
    // lines' row (13) or the one beyond it (15) where the delivery spot (to x 41) holds the first, the camp's span
    // over the junction's column (the terminal's gate above it), its gate facing the street.
    expect(camp.gx).toBeLessThanOrEqual(WORKS_JUNCTION[0]);
    expect(camp.gx + camp.w).toBeGreaterThan(WORKS_JUNCTION[0]);
    expect([BUS_LINE.gy, BUS_LINE.gy + 2]).toContain(camp.gy);
    expect(camp.face).toBe('n');
    // The capital road's end and the works' junction share row 11: the track and its street are one straight line.
    // The only wear off it is the short spurs down into the yard lines (row 12, the lines' length), nothing else.
    const off = city.tracks!.filter((t) => t.gy !== 11);
    for (const t of off) {
      expect(t.gy).toBe(11 + 1);
      expect(t.gx).toBeGreaterThanOrEqual(BUS_LINE.gx);
      expect(t.gx).toBeLessThanOrEqual(DELIVERY_SPOT.gx + DELIVERY_SPOT.w);
    }
    expect(city.tracks!.filter((t) => t.gy === 11).length).toBeGreaterThan(off.length);
  });

  it('works vehicles stand in the lines beside the port\'s gate, never over the works\' picture, and never vanish', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    const lines = city.lots.filter((l) => l.name === BUS_LINE.name || l.name === DELIVERY_SPOT.name);
    // The two lines side by side (the bus line, then the lorries' pull-through delivery spot), from end to end.
    const gx = Math.min(...lines.map((l) => l.gx));
    const yard = { gx, gy: lines[0]!.gy, w: Math.max(...lines.map((l) => l.gx + l.w)) - gx, h: 1 };
    const port = city.lots.find((l) => l.name === PORT_WORKS.name)!;
    // Standing or going round: in the yard or on the track by its gate, where the way round into the lines starts
    // (src/city/desert/siteYard.ts lineIn: from the track's lane, row 11, across the reserve band down into the line,
    // row 13), never in the port's picture.
    const inside = (x: number, y: number): boolean => x >= yard.gx * 40 && x <= (yard.gx + yard.w) * 40 && y >= CAPITAL_GATE.cell[1] * 40 && y <= (yard.gy + yard.h) * 40;
    const overPort = (x: number, y: number): boolean => x > port.gx * 40 && x < (port.gx + port.w) * 40 && y > port.gy * 40 && y < (port.gy + port.h) * 40;
    let parked = 0;
    while (city.clock < 70) {
      city.advance(1);
      const movers = inner(city).sand?.movers ?? [];
      inner(city).sandView = undefined;
      // Every works vehicle off the road is drawn, wherever it is.
      expect((city.sandCars ?? []).map((v) => v.uid).sort()).toEqual(movers.map((m) => m.uid).sort());
      for (const v of city.sandCars ?? []) {
        expect(overPort(v.x, v.y)).toBe(false);
        if (v.above !== undefined) { expect(inside(v.x, v.y)).toBe(true); parked += 1; }
      }
    }
    expect(parked).toBeGreaterThan(20);
  }, 120_000);
});

describe('the chain\'s people (demand follows the city)', () => {
  const p = SAFFRON_GROWTH.people;
  it('the port\'s jobs bring the households, each year more; nothing comes for a port nobody can reach', () => {
    const years = Array.from({ length: 10 }, (_, i) => chainYear(p, i + 1, true, i === 0 ? 1300 : 0));
    for (let i = 1; i < 10; i++) expect(years[i]!.homes).toBeGreaterThan(years[i - 1]!.homes);
    expect(years[0]!.homes).toBeLessThan(3000);
    expect(years[9]!.homes).toBeGreaterThan(40_000);
    expect(years[2]!.offices).toBe(0);
    expect(years[3]!.offices).toBeGreaterThan(0);
    const cut = chainYear(p, 3, false, 0);
    expect(cut).toMatchObject({ homes: 0, offices: 0 });
  });

  it('a city with its port road grows more homes than one without; the gates bring visitors for what it has', () => {
    const linked = createCity(SAFFRON, 2), alone = createCity(SAFFRON, 2);
    alone.apply({ t: 'next' });
    alone.apply({ t: 'road', cells: [{ gx: 20, gy: 26 }, { gx: 34, gy: 26 }], type: 'street', over: true });
    seasons(linked, 3, true);
    seasons(alone, 3);
    // Residents of the homes standing and being built.
    const homes = (v: CityView): number => homeResidents(inner(v)) + placed(v).filter((l) => l.kind === 'home' && l.level === 0).length * 1000;
    expect(homes(linked)).toBeGreaterThan(homes(alone));
    expect(inner(alone).wanted!.homes).toBeLessThan(inner(linked).wanted!.homes);
    // The desert's building site and the contractors' camp draw nobody by the gates; the market and the port do,
    // and both open in year 2 (design chain steps 8 and 10), so the linked city is played on into it.
    expect(visitorsOf(inner(createCity(SAFFRON, 2)))).toBe(0);
    expect(visitorsOf(inner(linked))).toBe(0);
    seasons(linked, 2, true);
    expect(inner(linked).year).toBe(2);
    expect(visitorsOf(inner(linked))).toBeGreaterThan(0);
  }, 120_000);
});

describe('the capital\'s link road', () => {
  it('is two lanes each way, built modestly, and its traffic reaches the port along your street', () => {
    const city = createCity(SAFFRON, 1);
    const road = city.roads[0]!;
    expect(lanesPerLink(road)).toBe(2);
    expect(SAFFRON.roads[0]!.widens?.to).toBe('highway');
    city.apply({ t: 'next' });
    expect(portStreets(city)).toBe(true);
    seasons(city, 2);
    expect(inner(city).census!.linked).toBe(true);
    // At least the petrol station's trigger (design chain step 3): a young works road's traffic.
    expect(inner(city).census!.vehicles).toBeGreaterThanOrEqual(SAFFRON_GROWTH.needs.find((s) => s.id === 'petrol')!.at);
  }, 120_000);
});

describe('road reserve', () => {
  it('is free, paints only open sand, and a road built over it takes it', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    // The Council holds the port's corridor from the start (the highway's row 11, east of its end, and a band of one
    // row each side: rows 10 to 12): the player's comes on top.
    const corridor = [...city.reserve!].sort();
    expect(corridor.length).toBeGreaterThan(0);
    expect(corridor.every((k) => { const y = Number(k.split(',')[1]); return y >= 10 && y <= 12; })).toBe(true);
    const q = city.apply({ t: 'reserve', cells: [{ gx: 20, gy: 15 }, { gx: 21, gy: 15 }, { gx: 12, gy: 11 }, { gx: 10, gy: 2 }], on: true });
    expect(q).toMatchObject({ ok: true, cost: 0 });
    expect([...city.reserve!].sort()).toEqual([...corridor, '20,15', '21,15'].sort());
    expect(city.apply({ t: 'road', cells: [{ gx: 18, gy: 15 }, { gx: 24, gy: 15 }], type: 'street', over: true }).ok).toBe(true);
    expect([...city.reserve!].sort()).toEqual(corridor);
    expect(city.apply({ t: 'reserve', cells: [{ gx: 25, gy: 18 }], on: true }).ok).toBe(true);
    expect(city.apply({ t: 'reserve', cells: [{ gx: 25, gy: 18 }], on: false }).ok).toBe(true);
    expect([...city.reserve!].sort()).toEqual(corridor);
  });

  it('keeps the highway\'s row free: a street from its end straight east to the port\'s gate quotes ok, along one row', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    // The works' junction is on the highway's row, below the terminal's gate (the port's street goes north from it).
    const gate = { gx: WORKS_JUNCTION[0], gy: WORKS_JUNCTION[1] };
    expect(gate.gy).toBe(CAPITAL_GATE.cell[1]);
    for (let gx = 17; gx < gate.gx; gx++) expect(city.reserve!.has(`${gx},${gate.gy}`)).toBe(true);
    const q = city.quote({ t: 'road', cells: [{ gx: 16, gy: gate.gy }, gate], type: 'street' });
    expect(q.ok).toBe(true);
    expect(new Set((q.line ?? []).map((p) => p.y))).toEqual(new Set([gate.gy * 40]));
  });
});

describe('streets anywhere on open sand (the kit agent, November 29)', () => {
  it('a straight street off row 11 is accepted north–south and east–west; refusals are the budget or a lot', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    // x = 30 runs from row 16: row 13 is the Works Bus Line, row 14 its kerb room (a road keeps a cell off every lot)
    // and row 15 its turning head's (a head keeps off every lot too: round 2 of the port street).
    const ns = city.quote({ t: 'road', cells: [{ gx: 30, gy: 16 }, { gx: 30, gy: 21 }], type: 'street', over: true });
    const ew = city.quote({ t: 'road', cells: [{ gx: 27, gy: 17 }, { gx: 33, gy: 17 }], type: 'street', over: true });
    expect([ns.ok, ew.ok]).toEqual([true, true]);
    expect(city.quote({ t: 'road', cells: [{ gx: 30, gy: 13 }, { gx: 30, gy: 19 }], type: 'street' }).why).toMatch(/Works Bus Line/);
    expect(city.quote({ t: 'road', cells: [{ gx: 30, gy: 15 }, { gx: 30, gy: 21 }], type: 'street' }).why).toMatch(/Works Bus Line stands too close/);
    // Right after the first street the purse is nearly empty: a 6-cell street is too dear until the next payday.
    expect(city.apply({ t: 'road', cells: [{ gx: 16, gy: 11 }, { gx: 42, gy: 11 }], type: 'street', over: true }).ok).toBe(true);
    expect(city.quote({ t: 'road', cells: [{ gx: 27, gy: 17 }, { gx: 33, gy: 17 }], type: 'street', over: true }).why).toMatch(/Too dear/);
  });
});

describe('turning heads and ruts (round 2 of the port street)', () => {
  it('a street whose turning head would reach onto a lot is refused; the guide\'s port street ends where its head fits; no head meets a lot as the city grows', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    inner(city).money = 1e9;
    expect(city.apply({ t: 'road', cells: PORT_ROAD, type: 'street', over: true }).ok).toBe(true);
    // A cell short of the gate, the head's circle and kerb would reach into the terminal: refused like a road's paving.
    const short = [{ gx: PORT_GATE[0], gy: 11 }, { gx: PORT_GATE[0], gy: PORT_GATE[1] + 1 }];
    expect(city.quote({ t: 'road', cells: short, type: 'street', over: true }).why).toMatch(/Saffron Port stands too close/);
    expect(portStreetIdea(city)).toEqual(PORT_STREET);
    expect(city.apply({ t: 'road', cells: PORT_STREET, type: 'street', over: true }).ok).toBe(true);
    seasons(city, 4, true);
    const net = inner(city).net;
    const hit = city.lots.filter((l) => l.level > 0 && headMeetsBox(lotRect(l), net)).map((l) => l.name);
    expect(hit).toEqual([]);
  }, 300_000);

  it('no rut lies on or under a road\'s footprint (paving, kerbs, sidewalks, a turning head), when it is built or later', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    expect(city.apply({ t: 'road', cells: PORT_ROAD, type: 'street' }).ok).toBe(true);
    // Year 2's port users cross the sand from the first street to the gate: ruts where the port street will run.
    while (city.year === 1 || city.phase !== 'day') { if (city.phase !== 'day') city.apply({ t: 'next' }); else city.advance(20); }
    while (city.phase === 'day') city.advance(20);
    const onIt = (t: { gx: number; gy: number }): boolean => Math.abs(t.gx - PORT_GATE[0]) <= 1 && t.gy > PORT_GATE[1] && t.gy < WORKS_JUNCTION[1];
    expect(city.tracks!.filter(onIt).length).toBeGreaterThan(2);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    inner(city).money = 1e9;
    expect(city.apply({ t: 'road', cells: PORT_STREET, type: 'street', over: true }).ok).toBe(true);
    const under = (): string[] => (city.tracks ?? []).filter((t) => markOnRoad(footprintOf(inner(city).net), t.x ?? t.gx * 40, t.y ?? t.gy * 40, t.a)).map((t) => `${t.gx},${t.gy}`);
    expect(under()).toEqual([]);
    seasons(city, 2);
    expect(under()).toEqual([]);
  }, 300_000);
});

describe('saves', () => {
  it('round-trip the tracks, the reserve and the blocks that grew', () => {
    const city = createCity(SAFFRON, 7);
    seasons(city, 3, true);
    city.apply({ t: 'reserve', cells: [{ gx: 40, gy: 20 }, { gx: 41, gy: 20 }], on: true });
    const json = JSON.stringify(city.save());
    const back = createCity(SAFFRON, 7, JSON.parse(json));
    expect(fingerprint(back)).toBe(fingerprint(city));
    expect([...back.reserve!].sort()).toEqual([...city.reserve!].sort());
    expect(back.tracks!.map((t) => `${t.gx},${t.gy}`).sort()).toEqual(city.tracks!.map((t) => `${t.gx},${t.gy}`).sort());
    expect(JSON.stringify(back.save())).toBe(json);
  });

  it('a Saffron Bay save from the fixed map restarts the city with one line; other cities load as before', () => {
    const old = createCity(SAFFRON_SURVEY, 1);
    const city = createCity(SAFFRON, 1, JSON.parse(JSON.stringify(old.save())));
    expect(city.lots).toHaveLength(SAFFRON.lots.length);
    expect(city.drainEvents().some((e) => e.t === 'toast' && e.text === REBUILT)).toBe(true);
    expect(SAFFRON_STREETS.length).toBeGreaterThan(2);
  });

  it('a desert save from an older layout (the highway or the port moved since) restarts the city with one line', () => {
    const saved = { ...JSON.parse(JSON.stringify(createCity(SAFFRON, 1).save())), layout: 1 };
    const city = createCity(SAFFRON, 1, saved);
    expect(city.drainEvents().some((e) => e.t === 'toast' && e.text === REBUILT)).toBe(true);
    expect(city.year).toBe(1);
  });
});
