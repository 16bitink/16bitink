import type { Leg, Place, Standing, Tour } from './day';
import type { City } from './state';
import { carById, fleetOf } from './households';
import { chooseSpot } from './parking';
import { drive, newLeg } from './legs';
import { aimOf, pullingOut, standingAccess } from './manoeuvre';
import { accessOf, accessPoint } from './places';
import { emptyTour, nearestGate, sendAway } from './kerbside';

/**
 * Nobody stands in a running lane for good (round 9, the coordinator's gridlock): a car standing in its lane (double
 * parked, a delivery, a taxi, a move that did not fit, a driver who gave up) drives on after STAND_MOST seconds of
 * clock, as a real driver would: its next leg if it has one, home (another space) for a household's car, or out
 * through a city gate for anybody else's.
 */

/** Seconds of clock a car may stand in a running lane before it drives on. */
export const STAND_MOST = 40;

/** When each car first stood in its lane (by its standing, so a car that moves on starts again). */
const since = new WeakMap<Standing, number>();

/** Every car standing in its lane too long drives on now. */
export function driveOnStanders(c: City): void {
  const leaving = new Set(c.day.waiting.map((l) => l.leaving));
  for (const spot of c.day.spots.values()) {
    for (const e of spot.cars) {
      if (!inLane(e) || e.edge || leaving.has(e)) continue;
      const t = since.get(e);
      // A new day's clock starts again at 0: so does its time standing.
      if (t === undefined || t > c.clock) { since.set(e, c.clock); continue; }
      if (c.clock - t < STAND_MOST) continue;
      // Looked at again only after another STAND_MOST (its way may not be clear yet).
      since.set(e, c.clock);
      driveOn(c, e);
    }
  }
}

/** A car whose stand-in blocks its lane (it stopped in the lane, or was kept at the road). */
const inLane = (e: Standing): boolean => (e.blockUid ?? -1) >= 0;

/** Its stay ends now if it has one; otherwise a household's car drives home, anybody else's to a gate. */
function driveOn(c: City, e: Standing): void {
  const at = c.day.stays.findIndex((s) => s.parked === e);
  if (at >= 0) {
    const stay = c.day.stays[at]!;
    c.day.stays = c.day.stays.map((s, i) => (i === at ? { ...stay, until: Math.min(stay.until, c.clock) } : s));
    return;
  }
  if (e.household !== undefined) { driveHome(c, e); return; }
  const like = c.day.plan[0];
  if (like) sendAway(c, e, like, 0);
}

/** A household's car standing in a lane with nobody to drive it: home by road, to a space other than this one. */
function driveHome(c: City, e: Standing): void {
  const car = carById(c, e.uid);
  const house = car ? fleetOf(c).households.get(car.household) : undefined;
  if (!car || car.leg || !house) return;
  const home: Place = { lot: house.lot };
  const t: Tour = { id: -1, from: home, to: home, purpose: 'through', leave: c.clock, until: null, stay: 0, owns: true, value: 1, seed: house.seed, deadhead: true };
  const spot = chooseSpot(c, home, c.clock, true, [e.spot.key]);
  const leg = newLeg(c, t, false, { mode: 'car', minutes: 0, seconds: 0, coins: 0, spot, lines: [] });
  leg.car = car.uid;
  leg.leaving = e;
  leg.tried.push(e.spot.key);
  drive(c, leg, standingAccess(c, e), aimOf(c, leg) ?? accessOf(c, home));
}

/**
 * A car standing in its lane whose way is behind it and whose turn round has not fitted for a while (the lanes round
 * it jammed): it gives that way up and drives on the way it faces, to the nearest gate ahead, as a driver would.
 * True: it has a new leg (the old one is over).
 */
export function awayIfStuck(c: City, leg: Leg): boolean {
  const e = pullingOut(leg);
  if (!e?.turnStuck) return false;
  e.turnStuck = undefined;
  const from = standingAccess(c, e);
  const gate = nearestGate(c, accessPoint(c, from), e.stood?.a, (to) => c.traffic.estimate(from, to, leg.tour.value).reachable);
  if (!gate) return false;
  leg.done = true;
  // Its turn round is given up: it stands where it got to and sets off forward from there.
  if (e.edge) { c.traffic.sweeps.drop(e.uid); e.stood = e.edge.at ?? e.stood; e.edge = undefined; }
  if (leg.tour.chain) leg.tour.chain.now = leg.tour.chain.stops.length + 1;
  const away = newLeg(c, emptyTour(gate, gate, leg.tour), true, { mode: 'car', minutes: 0, seconds: 0, coins: 0, spot: null, lines: [] });
  away.car = leg.car;
  away.leaving = e;
  drive(c, away, from, accessOf(c, gate));
  return true;
}
