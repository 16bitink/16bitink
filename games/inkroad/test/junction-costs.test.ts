import { describe, expect, it } from 'vitest';
import { PAYDAYS } from '../src/city/clock';
import { saffronCell } from '../src/city/defs/saffronMap';
import { crashChance } from '../src/city/crashes';
import { wagesOf } from '../src/city/economy';
import { CONTROL_RUN, RING_CRASHES, signalsCost } from '../src/city/junctionCosts';
import { lastMonth } from '../src/city/money';
import { setControl } from '../src/sim/network';
import { pickControl } from '../src/guide/advisor/junctionPick';
import { answersFor } from '../src/guide/advisor/answers';
import type { CityView, Control, Junction, Movement, Quote, Road } from '../src/sim/types';
import { cityAtYear, inner, newCity, ok } from './city-helpers';

/** Roundabout or signals: real running costs, the ring's room, its fewer crashes, and the engineer's rule. */

/** Saffron Bay's crossroads at plan (22, 18), on the city's own grid. */
const NODE = saffronCell(22, 18) as readonly [number, number];
const at = (v: CityView, x: number, y: number): number => v.junctions.find((j) => j.cell.gx === x && j.cell.gy === y)!.id;

describe('running costs', () => {
  it('signals pay power and upkeep every month, on their own line', () => {
    const v = cityAtYear(4);
    const node = at(v, ...NODE);
    expect(v.quote({ t: 'control', node, control: 'signal' }).monthly).toBe(wagesOf(inner(v), CONTROL_RUN.signal));
    ok(v, { t: 'control', node, control: 'signal' });
    const c = inner(v);
    const lights = c.net.junctions.filter((j) => j.control === 'signal' || j.control === 'smart').length;
    expect(signalsCost(c)).toBe(lights * wagesOf(c, CONTROL_RUN.signal));
    v.advance(PAYDAYS[0] + 1 - v.clock);
    expect(lastMonth(c).costs.signals).toBe(signalsCost(c));
  });
  it('a roundabout costs little to run, far less than signals', () => {
    const v = cityAtYear(4);
    const q = v.quote({ t: 'control', node: at(v, ...NODE), control: 'roundabout' });
    expect(q.monthly).toBe(CONTROL_RUN.roundabout);
    expect(CONTROL_RUN.roundabout * 3).toBeLessThan(CONTROL_RUN.signal);
  });
});

describe('room for a ring', () => {
  it('buys the corners it takes beyond the crossroads', () => {
    const v = cityAtYear(4);
    const q = v.quote({ t: 'control', node: at(v, ...NODE), control: 'roundabout' });
    expect(q.ok).toBe(true);
    expect(q.land).toBeGreaterThan(0);
    expect(q.land).toBeLessThan(q.cost / 4);
  });
  it('is refused where water stands in the ring, and says so', () => {
    const v = cityAtYear(4);
    const c = inner(v);
    const [gx, gy] = NODE;
    c.net = { ...c.net, terrain: c.net.terrain.map((row, y) => (y === gy + 1 ? row.map((t, x) => (x === gx + 1 ? '~' : t)) : row)) };
    const q = v.quote({ t: 'control', node: at(v, gx, gy), control: 'roundabout' });
    expect(q.ok).toBe(false);
    expect(q.why).toMatch(/water/);
    expect(q.at).toBeDefined();
    expect(v.quote({ t: 'control', node: at(v, gx, gy), control: 'signal' }).ok).toBe(true);
  });
});

describe('crashes', () => {
  it('a roundabout has about half the crashes of signals in the rain', () => {
    const v = cityAtYear(4);
    const c = inner(v);
    v.advance(40);
    c.weather = { speed: 0.7, crashes: 0 };
    const node = at(v, ...NODE);
    const j = (control: Control): Junction => setControl(c.net, node, control).junctions.find((x) => x.id === node)!;
    const lights = crashChance(c, j('signal'));
    expect(lights).toBeGreaterThan(0);
    expect(crashChance(c, { ...j('signal'), control: 'roundabout' }) / lights).toBeCloseTo(RING_CRASHES[1], 5);
    c.weather = { speed: 1, crashes: 0 };
    expect(crashChance(c, j('signal'))).toBe(0);
  });
});

/** A crossroads of four streets, cars from each side by `from`, for the pure rule. */
function crossroads(from: readonly number[], over: Partial<CityView> = {}, ring: Quote = { ok: true, cost: 800_000, land: 0, works: 0 }): CityView {
  const ends = [{ x: 400, y: 0 }, { x: 0, y: 400 }, { x: -400, y: 0 }, { x: 0, y: -400 }];
  const roads = ends.map((e, i) => ({ id: i + 1, type: 'street', flyover: false, line: [{ x: 0, y: 0 }, e] }) as unknown as Road);
  const j = { id: 9, x: 0, y: 0, cell: { gx: 0, gy: 0 }, arms: [1, 2, 3, 4], control: 'yield', split: [] } as unknown as Junction;
  const moves = from.map((cars, i): Movement => ({ node: 9, fromRoad: i + 1, toRoad: ((i + 2) % 4) + 1, cars, wait: 12, share: 0.25, arrow: [], flyover: false }));
  const city = {
    junctions: [j], roads, controls: ['yield', 'roundabout', 'signal'] as Control[], clock: 60, movements: () => moves,
    quote: (cmd: { control: Control }) => (cmd.control === 'roundabout' ? ring : { ok: true, cost: 500_000, land: 0, works: 0 }), ...over,
  };
  return city as unknown as CityView;
}

describe('roundabout or signals', () => {
  it('even, moderate flows: a roundabout, and why in plain words', () => {
    const p = pickControl(crossroads([6, 5, 6, 5]), 9);
    expect(p?.control).toBe('roundabout');
    expect(p?.why).toMatch(/evenly/);
  });
  it('one road much busier: signals, smart ones when open', () => {
    expect(pickControl(crossroads([20, 2, 3, 2]), 9)?.control).toBe('signal');
    expect(pickControl(crossroads([20, 2, 3, 2]), 9)?.why).toMatch(/east/);
    expect(pickControl(crossroads([20, 2, 3, 2], { controls: ['yield', 'roundabout', 'signal', 'smart'] }), 9)?.control).toBe('smart');
  });
  it('no room for the ring: signals', () => {
    const p = pickControl(crossroads([6, 5, 6, 5], {}, { ok: false, why: 'No room for a circle: the water is in the way', cost: 0, land: 0, works: 0 }), 9);
    expect(p?.control).toBe('signal');
    expect(p?.why).toMatch(/No room/);
  });
  it('a very busy avenue: signals', () => {
    const c = crossroads([30, 25, 30, 25]);
    const wide = { ...c, roads: c.roads.map((r) => ({ ...r, type: 'avenue' })) } as unknown as CityView;
    expect(pickControl(wide, 9)?.control).toBe('signal');
  });
  it('the advisor offers only what the flows ask for, with its why', () => {
    const v = newCity();
    v.apply({ t: 'next' });
    v.advance(70);
    const p = { id: 'j', kind: 'junction', bar: 'trips', score: 60, place: '', cause: '', at: null, r: 0, ref: 0 } as const;
    const node = v.junctions.find((j) => j.arms.length >= 4)!.id;
    const fix = answersFor(v, { ...p, ref: node }).filter((a) => a.act.t === 'control');
    expect(fix.length).toBeLessThanOrEqual(1);
    for (const a of fix) expect(a.why?.length).toBeGreaterThan(10);
  });
});
