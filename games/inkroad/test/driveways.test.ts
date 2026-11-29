/**
 * Driveways on any side (Saffron Bay grows on the player's streets: a block faces its street north, south, east or
 * west, or a diagonal street through a short driveway). For a block facing each side: its cars leave and arrive, park,
 * and never stand in the lane with nobody ahead of them for more than a few seconds (part 1 once saw a household van
 * stand over 40 s).
 */
import { describe, expect, it } from 'vitest';
import type { CarStore } from '../src/sim/store';
import { LANE_T } from '../src/sim/track';
import type { CityView, Pt } from '../src/sim/types';
import { pointAt } from '../src/sim/geom';
import { VEHICLES } from '../src/sim/constants';
import { inner } from './city-helpers';
import { drivewayTown } from './drivewayTown';

/**
 * Seconds a car may stand in its lane at a driveway, turning in or out. Pulling out into the near lane holds it 4 to 7
 * s; crossing to the far lane (a left turn out) holds it the whole crossing, 10 to 15 s (the fixed survey's own driveways
 * reach 18 s: the manoeuvre engine's, November 29). Part 1 saw 40 s.
 */
const STAND_LIMIT = 16;
/** A car within this of its lane's end waits at a junction, not in the lane. */
const AT_LINE = 20;

interface Stand { uid: number; key: string; s: number; since: number; kind: number }
/** Pixels from a block's driveway within which a standing car is that driveway's (turning in or out). */
const BY_DRIVEWAY = 60;
const TAXI = VEHICLES.indexOf('taxi');

/** Where the blocks' driveways meet their roads. */
function driveways(city: CityView, ids: readonly number[]): Pt[] {
  return ids.flatMap((id) => {
    const a = city.lots.find((l) => l.id === id)?.access;
    const road = a ? city.roads.find((r) => r.id === a.road) : undefined;
    return a && road ? [pointAt(road.line, a.s)] : [];
  });
}

/**
 * Plays to the end of the day, every second, keeping the longest stand of any car in a lane by one of the blocks'
 * driveways with nobody ahead (a car turning in or out, holding the lane).
 */
function watchDay(city: CityView, ids: readonly number[]): { readonly worst: number; readonly who: string } {
  const doors = driveways(city, ids);
  const byDoor = (x: number, y: number): boolean => doors.some((p) => Math.hypot(p.x - x, p.y - y) < BY_DRIVEWAY);
  const cars = city.cars as unknown as CarStore;
  const seen = new Map<number, Stand>();
  let worst = 0, who = '';
  // The day under way was planned before the blocks stood: play it out, then watch the next one.
  while (city.phase === 'day') city.advance(20);
  while (city.phase !== 'day') city.apply({ t: 'next' });
  while (city.phase === 'day') {
    city.advance(1);
    for (let i = 0; i < cars.count; i++) {
      const t = cars.track[i];
      if (!cars.alive[i] || !t) continue;
      const uid = cars.uid[i]!;
      // A car double-parked in the lane stands there by choice (the fines teach that), and a taxi stops at the kerb
      // to let its rider out (src/city/kerbside.ts): neither is a driveway's.
      const leg = inner(city).day.legs[cars.tag[i]!];
      const doubled = leg?.spot?.kind === 'double' || leg?.leaving?.spot.kind === 'double' || cars.kind[i] === TAXI;
      const standing = !doubled && t.kind === LANE_T && cars.v[i]! < 1 && cars.ahead[i]! < 0 && t.len - cars.s[i]! > AT_LINE && byDoor(cars.x[i]!, cars.y[i]!);
      const was = seen.get(uid);
      if (!standing) { seen.delete(uid); continue; }
      if (!was || was.key !== t.key || Math.abs(was.s - cars.s[i]!) > 2) { seen.set(uid, { uid, key: t.key, s: cars.s[i]!, since: city.clock, kind: cars.kind[i]! }); continue; }
      const long = city.clock - was.since;
      if (long > worst) { worst = long; who = `car ${uid} kind ${was.kind} on ${t.key} at ${cars.s[i]!.toFixed(0)} of ${t.len.toFixed(0)} px, state ${cars.state[i]}, clock ${city.clock.toFixed(0)}`; }
    }
  }
  return { worst, who };
}

describe('driveways on every side', () => {
  it('blocks facing north, south, east, west and a diagonal street each have a driveway on their own street', () => {
    const { city, ids, diagonal } = drivewayTown();
    for (const id of ids) {
      const l = city.lots.find((x) => x.id === id)!;
      expect(l.access, l.name).not.toBeNull();
    }
    const d = city.lots.find((x) => x.id === diagonal)!;
    const road = city.roads.find((r) => r.id === d.access!.road)!;
    // The diagonal block's driveway is on the diagonal street.
    expect(road.cells.some((x, i) => i > 0 && x.gx !== road.cells[i - 1]!.gx && x.gy !== road.cells[i - 1]!.gy)).toBe(true);
  });

  it.each([1, 2, 3])('a workday (seed %i): every block\'s cars leave and arrive and park, and none stands in the lane for long', (seed) => {
    const { city, ids } = drivewayTown(seed);
    const { worst, who } = watchDay(city, ids);
    const stats = inner(city).day.stats.lots;
    for (const id of ids) {
      const l = city.lots.find((x) => x.id === id)!;
      const t = stats.get(id);
      // Homes send trips out (and their cars come home); shops and offices take cars in and park them.
      expect(t?.trips.w ?? 0, `${l.name}: trips`).toBeGreaterThan(0);
      if (l.kind !== 'home') expect(t?.parking.w ?? 0, `${l.name}: parked`).toBeGreaterThan(0);
    }
    expect(worst, who).toBeLessThanOrEqual(STAND_LIMIT);
  }, 300_000);
});
