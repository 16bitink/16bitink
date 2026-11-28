import { describe, expect, it } from 'vitest';
import { PAID_CITIES } from '../content/paid';
import { beginner } from '../src/city/bots/beginner';
import { createCity } from '../src/city/city';
import { DAYS_PER_MONTH, MONTH_SECONDS, PAYDAYS } from '../src/city/clock';

const FIVE_DAYS = (5 / DAYS_PER_MONTH) * MONTH_SECONDS;
import { SAFFRON_SURVEY as SAFFRON } from '../src/city/defs/saffronSurvey';
import { sumLedgers } from '../src/city/money';
import { SAVE_VERSION } from '../src/city/save';
import { STEP } from '../src/sim/constants';
import type { CityDef, CityView, Ledger } from '../src/sim/types';
import { cityAtYear, inner, newCity, ok, runDay } from './city-helpers';
import { monthlyBudget } from '../src/city/economy';
import { RUN_NOTES } from '../src/city/tune';

/** Twelve paydays a year, three a drawn day (docs/inkroad-design.md "A minute of play"). */
type Row = readonly [string, number, number, number, number, number, readonly number[]];

/**
 * Each review's money, the season's takings, approval and bars: a beginner who acts only at the reviews, from year 1 of
 * Saffron Bay and in year 2 of two paid cities, played twice from the same seed: with three paydays a season, and with
 * one at its night (`oncePaid`, the books before months). Nothing it does starts inside a day, so the two must agree.
 */
const takings = (books: readonly Ledger[]): number => Object.values(sumLedgers(books).income).reduce((a, b) => a + b, 0);

/** A year at its card, rich, without playing the years before. */
function rich(def: CityDef, seed: number, year: number): CityView {
  const v = createCity(def, seed);
  const c = inner(v);
  c.money = 500_000_000;
  while (v.year < year) { c.phase = 'yearEnd'; v.apply({ t: 'next' }); }
  return v;
}

function reviews(v: CityView, years: number): Row[] {
  const rows: Row[] = [];
  const last = v.year + years - 1;
  while (v.year <= last && v.phase !== 'replaced' && v.phase !== 'cityDone') {
    if (v.phase === 'day') {
      runDay(v);
      const bars = Object.values(v.bars).map((b) => Math.round(b * 1000) / 1000);
      rows.push([v.def.id, v.year, v.season, v.money, takings(v.books), Math.round(v.approval * 1000) / 1000, bars]);
      continue;
    }
    if (v.phase === 'review') beginner.act(v, 'review', 0);
    v.apply({ t: 'next' });
  }
  return rows;
}

describe('months', () => {
  it('a year makes twelve paydays, at the three points of each drawn day', () => {
    const v = newCity();
    const c = inner(v);
    ok(v, { t: 'next' });
    const paid: [number, number][] = [];
    let books = c.books;
    while (v.year === 1 && v.phase !== 'yearEnd') {
      if (v.phase !== 'day') { v.apply({ t: 'next' }); continue; }
      v.advance(STEP);
      if (c.books !== books) { paid.push([v.season, Math.round(c.clock)]); books = c.books; }
    }
    expect(paid).toHaveLength(12);
    expect(paid).toEqual([0, 1, 2, 3].flatMap((s) => PAYDAYS.map((at): [number, number] => [s, at])));
    expect(v.month).toBe(11);
  }, 60_000);

  it('a season paid in three months ends where it did with one payday: money, takings, approval, bars', () => {
    const both = (make: () => CityView, years: number): void => {
      const monthly = reviews(make(), years);
      const once = make();
      inner(once).oncePaid = true;
      expect(monthly.length).toBeGreaterThan(0);
      expect(reviews(once, years)).toEqual(monthly);
    };
    // Two Saffron years (four took over two minutes with real cars): the same comparison, faster.
    both(() => createCity(SAFFRON, 7), 2);
    for (const id of ['harbour', 'rivers']) both(() => rich(PAID_CITIES.find((d) => d.id === id)!, 3, 2), 1);
  }, 120_000);

  it('approval moves at each payday, a third of the way, and the bills come a third at a time', () => {
    const v = cityAtYear(3);
    const c = inner(v);
    const dawn = v.approval;
    const steps: number[] = [];
    for (const at of PAYDAYS.slice(0, 2)) { while (c.clock < at + 1) v.advance(1); steps.push(v.approval); }
    runDay(v);
    steps.push(v.approval);
    expect(steps.every((a) => a !== dawn)).toBe(true);
    const month = monthlyBudget(v);
    expect(v.books.every((l) => l.income.budget === month)).toBe(true);
    expect(sumLedgers(v.books).income.budget).toBe(month * 3);
    expect(v.lastBars.approval).toBe(dawn);
  });

  it('works last a fixed stretch of clock from their start, across a payday', () => {
    const v = cityAtYear(3);
    const c = inner(v);
    while (c.clock < PAYDAYS[0] - 4) v.advance(1);
    const r = c.net.roads.find((x) => x.type === 'street' && v.quote({ t: 'upgrade', road: x.id, type: 'avenue' }).ok)!;
    // Five days (about 10 s) begun 4 s before March's payday are still on after it, and over 10 s after they began.
    expect(v.quote({ t: 'upgrade', road: r.id, type: 'avenue' })).toMatchObject({ works: 5 / 30, opens: 1 });
    const begun = c.clock;
    ok(v, { t: 'upgrade', road: r.id, type: 'avenue' });
    const works = (): number => c.net.roads.find((x) => x.id === r.id)!.works;
    expect(works()).toBeGreaterThan(0);
    while (c.clock < begun + FIVE_DAYS - 2) v.advance(1);
    expect(c.clock).toBeGreaterThan(PAYDAYS[0]);
    expect(works()).toBeGreaterThan(0);
    v.advance(3);
    expect(works()).toBe(0);
    expect(v.month).toBe(1);
  });
});

describe('month saves', () => {
  it('a save at a review round-trips, month and books included', () => {
    const v = cityAtYear(2);
    runDay(v);
    const json = JSON.stringify(v.save());
    const back = createCity(SAFFRON, 7, JSON.parse(json));
    expect([back.phase, back.month, back.books.length]).toEqual(['review', 2, 3]);
    expect(JSON.stringify(back.save())).toBe(json);
  });

  it('a save in a day keeps the paydays it had, and does not pay them twice', () => {
    const v = cityAtYear(2);
    const dawn = v.approval;
    v.advance(90);
    const month0 = v.lastLedger;
    const back = createCity(SAFFRON, 7, JSON.parse(JSON.stringify(v.save())));
    expect([back.phase, back.clock, back.month, back.approval]).toEqual(['day', 0, 1, dawn]);
    runDay(back);
    expect(back.books).toHaveLength(3);
    expect(back.books[0]).toEqual(month0);
    expect(sumLedgers(back.books).income.budget).toBe(monthlyBudget(back) * 3);
  });

  it('an old save (one payday a season) loads at the start of its season, with its works in months', () => {
    const v = cityAtYear(3);
    runDay(v);
    ok(v, { t: 'next' });
    const r = inner(v).net.roads.find((x) => x.type === 'street' && v.quote({ t: 'upgrade', road: x.id, type: 'avenue' }).ok)!;
    const now = v.save() as Record<string, unknown> & { net: { roads: { id: number; works: number }[] }; books: Ledger[] };
    const { month: _m, books, ...rest } = now;
    const old = {
      ...rest, v: 1, lastLedger: sumLedgers(books),
      net: { ...now.net, roads: now.net.roads.map((x) => (x.id === r.id ? { ...x, works: 1 } : x)) },
    };
    expect(SAVE_VERSION).toBe(3);
    const back = createCity(SAFFRON, 7, JSON.parse(JSON.stringify(old)));
    expect([back.year, back.phase, back.season, back.month]).toEqual([3, 'day', 1, 3]);
    expect(back.roads.find((x) => x.id === r.id)!.works).toBe(3);
    // A version 1 save counted coins: on the way up its money became notes (saveMoney.ts).
    expect(takings(back.books)).toBeCloseTo(takings(books) * RUN_NOTES, -2);
  });

  it('a version 2 save (coins) loads in notes: the purse, the books and the prices', () => {
    const v = cityAtYear(3);
    runDay(v);
    const now = v.save() as Record<string, unknown>;
    const old = { ...now, v: 2, money: 240, capital: undefined, prices: { park: 1, parkPeak: 2, fine: 4, toll: 1, tollPeak: 2, fare: 1, zone: 0 } };
    const back = createCity(SAFFRON, 7, JSON.parse(JSON.stringify(old)));
    expect(back.money).toBe(240 * RUN_NOTES);
    expect(back.prices).toEqual({ park: 1.5, parkPeak: 3, fine: 150, toll: 1, tollPeak: 2, fare: 1, zone: 0 });
    expect(inner(back).capital).toBe(0);
  });
});
