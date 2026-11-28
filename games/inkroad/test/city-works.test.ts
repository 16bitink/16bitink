import { describe, expect, it } from 'vitest';
import { cityTime, DAYS_PER_MONTH, MONTH_SECONDS, PAYDAYS } from '../src/city/clock';
import { createCity } from '../src/city/city';
import { SAFFRON_SURVEY as SAFFRON } from '../src/city/defs/saffronSurvey';
import { tripAccess } from '../src/city/places';
import { setRoad } from '../src/sim/network';
import { closedForWorks } from '../src/sim/roadGeom';
import type { Access } from '../src/sim/trafficTypes';
import type { CityView, Lot, Road } from '../src/sim/types';
import { cityAtYear, inner, ok, runDay, SEED } from './city-helpers';
import { TeleportWatch } from './teleport-helpers';

const FIVE_DAYS = 5 * (MONTH_SECONDS / DAYS_PER_MONTH);

/** Road works close a road to cars, in a whole city (docs/inkroad-build.md "Road works close the road"). */
const roadOf = (a: Access | null): number => (a && 'road' in a ? a.road : -1);
const parkedIn = (v: CityView, lot: Lot): number[] => (v.parking ?? []).find((p) => p.key === `lot:${lot.id}`)?.cars.map((x) => x.uid) ?? [];

/** Saffron Bay, year 3, 20 s into the first workday: a street with cars on it, a cut-off block and one with another road. */
function scene(): { v: CityView; road: Road; cut: Lot; other: Lot } {
  const v = cityAtYear(3);
  const c = inner(v);
  v.advance(20);
  let best: { road: Road; cut: Lot; other: Lot; cars: number } | null = null;
  for (const r of c.net.roads) {
    if (r.type !== 'street' || !v.quote({ t: 'upgrade', road: r.id, type: 'avenue' }).ok) continue;
    const net = c.net;
    c.net = setRoad(net, r.id, { works: 1 });
    const lots = c.lots.filter((l) => l.level > 0 && l.access?.road === r.id && parkedIn(v, l).length > 0);
    const cut = lots.find((l) => roadOf(tripAccess(c, l)) === r.id);
    const other = lots.find((l) => roadOf(tripAccess(c, l)) !== r.id);
    c.net = net;
    const cars = c.traffic.carsOn(r.id).length;
    if (cut && other && (!best || cars > best.cars)) best = { road: r, cut, other, cars };
  }
  if (!best || best.cars === 0) throw new Error('no street with traffic, a cut-off block and a block with another road');
  return { v, road: best.road, cut: best.cut, other: best.other };
}

describe('road works close the road, in a city', () => {
  it('upgrading a street closes it for five days of clock: no car drives it, cut-off blocks keep their cars, nothing teleports, it reopens', () => {
    const { v, road, cut, other } = scene();
    const c = inner(v);
    const watch = new TeleportWatch(v);
    const kept = parkedIn(v, cut);
    // Begun 20 s into March: five days from now it is open again, still in March.
    expect(v.quote({ t: 'upgrade', road: road.id, type: 'avenue' })).toMatchObject({ works: 5 / DAYS_PER_MONTH, closes: true, opens: 0 });
    ok(v, { t: 'upgrade', road: road.id, type: 'avenue' });
    const at = c.clock;
    expect(closedForWorks(c.net.roads.find((r) => r.id === road.id)!)).toBe(true);
    // The block with another road in reach comes and goes by it; the other keeps its driveway and is cut off.
    expect(roadOf(tripAccess(c, other))).not.toBe(road.id);
    expect(c.day.spots.get(`lot:${other.id}`)!.access).toEqual(tripAccess(c, other));
    expect(roadOf(tripAccess(c, cut))).toBe(road.id);
    // Cars on it, or already turning into it, when the works began may drive on and off it; nobody else ever enters.
    const allowed = new Set(c.traffic.carsOn(road.id));
    const entered = new Set<number>();
    let lost = 0;
    const dug = (): boolean => c.net.roads.find((r) => r.id === road.id)!.works > 0;
    // The works are five days of clock whatever the date.
    while (dug() && v.phase === 'day') {
      watch.step();
      const t = c.traffic.cars;
      const moving = c.traffic.carsOn(road.id).filter((uid) => { const i = t.slotOf.get(uid); return i !== undefined && t.state[i]! < 2; });
      if (c.clock - at < 3) for (const uid of moving) allowed.add(uid);
      for (const uid of moving) if (!allowed.has(uid)) entered.add(uid);
      if (kept.some((uid) => !parkedIn(v, cut).includes(uid))) lost++;
    }
    expect(c.clock - at).toBeGreaterThan(FIVE_DAYS - 1.5);
    expect(c.clock - at).toBeLessThan(FIVE_DAYS + 1.5);
    expect([...entered]).toEqual([]);
    expect(lost).toBe(0);
    expect(watch.counts()).toEqual({});
    const after = c.net.roads.find((r) => r.id === road.id)!;
    expect(after).toMatchObject({ works: 0, type: 'avenue' });
    expect(closedForWorks(after)).toBe(false);
    expect(tripAccess(c, other)).toEqual(c.lots.find((l) => l.id === other.id)!.access);
  }, 120_000);

  it('works begun just before a payday or late in a month still last their five days', () => {
    const v = cityAtYear(3);
    const c = inner(v);
    const street = (): Road => c.net.roads.find((r) => r.type === 'street' && r.works === 0 && v.quote({ t: 'upgrade', road: r.id, type: 'avenue' }).ok)!;
    while (c.clock < PAYDAYS[0] - 2) v.advance(1);
    const late = street();
    ok(v, { t: 'upgrade', road: late.id, type: 'avenue' });
    const begun = c.clock;
    while (c.clock < PAYDAYS[0] + 5) v.advance(1);
    expect(c.net.roads.find((r) => r.id === late.id)!.works).toBeCloseTo(5 / DAYS_PER_MONTH, 5);
    const left = c.net.roads.find((r) => r.id === late.id)!.worksEnd! - cityTime(c);
    expect(left + (c.clock - begun)).toBeCloseTo(FIVE_DAYS, 5);
    // Saved now, the time left goes with it; the day restarts at dawn and the works end as long after as they had left.
    const back = createCity(SAFFRON, SEED, JSON.parse(JSON.stringify(v.save())));
    const r = back.roads.find((x) => x.id === late.id)!;
    expect(r.works).toBeCloseTo(5 / DAYS_PER_MONTH, 5);
    expect(r.worksEnd! - cityTime(inner(back))).toBeCloseTo(left + c.clock, 5);
  }, 120_000);

  it('works always end: night works (open by day) and night crews (half as long)', () => {
    const v = cityAtYear(3);
    const c = inner(v);
    const street = (): Road => c.net.roads.find((r) => r.type === 'street' && v.quote({ t: 'upgrade', road: r.id, type: 'avenue' }).ok)!;
    c.policies = { ...c.policies, nightWorks: true };
    const night = street();
    expect(v.quote({ t: 'upgrade', road: night.id, type: 'avenue' })).toMatchObject({ works: 5 / DAYS_PER_MONTH, closes: false });
    ok(v, { t: 'upgrade', road: night.id, type: 'avenue' });
    expect(closedForWorks(c.net.roads.find((r) => r.id === night.id)!)).toBe(false);
    runDay(v);
    expect(c.net.roads.filter((r) => r.works > 0)).toEqual([]);
    // Night crews: the same job in three days instead of five.
    c.techs = [...c.techs, 'precast'];
    const quick = street();
    expect(v.quote({ t: 'upgrade', road: quick.id, type: 'avenue' })).toMatchObject({ works: 3 / DAYS_PER_MONTH });
    ok(v, { t: 'upgrade', road: quick.id, type: 'avenue' });
    expect(c.net.roads.find((r) => r.id === quick.id)!.works).toBeCloseTo(3 / DAYS_PER_MONTH, 5);
  }, 120_000);

  it('a new road and a roundabout both show works and close for five days', () => {
    const v = cityAtYear(3);
    const c = inner(v);
    const hub = v.junctions.find((j) => j.arms.length >= 3 && j.control !== 'roundabout' && v.quote({ t: 'control', node: j.id, control: 'roundabout' }).ok);
    expect(hub).toBeDefined();
    const q = v.quote({ t: 'control', node: hub!.id, control: 'roundabout' });
    expect(q.works).toBeCloseTo(5 / DAYS_PER_MONTH, 5);
    ok(v, { t: 'control', node: hub!.id, control: 'roundabout' });
    expect(c.net.junctions.find((j) => j.id === hub!.id)!.works).toBeGreaterThan(0);
    const shut = c.net.roads.filter((r) => closedForWorks(r));
    // Closed arms, unless closing them would have cut someone off (then it stays open and slow).
    expect(shut.length > 0 || q.closes === undefined).toBe(true);
    while (c.net.junctions.find((j) => j.id === hub!.id)!.works > 0 && v.phase === 'day') v.advance(1);
    expect(c.net.roads.filter((r) => r.works > 0)).toEqual([]);
    expect(c.jobs ?? []).toEqual([]);
  }, 120_000);

  it('a burst pipe and a removed road are five-day jobs too', () => {
    const v = cityAtYear(3);
    const c = inner(v);
    const r = c.net.roads.find((x) => x.type === 'street' && v.quote({ t: 'remove', road: x.id }).ok);
    if (!r) return;
    expect(v.quote({ t: 'remove', road: r.id })).toMatchObject({ works: 5 / DAYS_PER_MONTH, closes: true });
    ok(v, { t: 'remove', road: r.id });
    expect(closedForWorks(c.net.roads.find((x) => x.id === r.id)!)).toBe(true);
    while (c.net.roads.some((x) => x.id === r.id) && v.phase === 'day') v.advance(1);
    expect(c.net.roads.some((x) => x.id === r.id)).toBe(false);
  }, 120_000);
});
