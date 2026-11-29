import { STEP, TRIPS_PER_CAR } from '../sim/constants';
import { dayKindAt, NIGHT_END, WEEKEND_AT } from './clock';
import { carById, standCar } from './households';
import { arrivedAt, carAt, endOfTrip, goOn, homeOf, homeward, lastDeparture, leaveBy, queueAtPump, refuel } from './hops';
import { stand, unstand } from './stand';
import type { Access, Arrival, SpawnRequest } from '../sim/trafficTypes';
import type { Pt, VehicleKind } from '../sim/types';
import { periodAt } from './clock';
import type { Leg, Place, Spot, Standing, Tour } from './day';
import { lotById, emit, has, type City } from './state';
import { bank } from './money';
import { choices, driveSeconds, freeSeconds, pickMode, type Choice } from './modes';
import { accessExists } from './net';
import { chooseSpot, isLegal, priceAt, roughSpot, walkCells } from './parking';
import { accessOf, pointOf } from './places';
import { fareShare } from './rules/minibus';
import { scoreFine, scoreHomeCharge, scoreLost, scoreParking, scorePay, scorePricedOut, scoreTrip } from './score';
import { COST, DODGE, DOUBLE_PARK_SECONDS, SEARCH_TRIES, STOPS, WEATHER_PATIENCE } from './tune';
import { bestRide } from './transit';
import { placeKey } from './day';
import { catchChance, daring, doubleSpot, streetFine } from './fines';
export { catchChance, daring } from './fines';
import { aimAt, aimOf, arrivalSlot, backIn, crossClear, crossHold, pulledOut, pullingOut, readyAtEdge, standingAccess, stoppedAt, turnIn } from './manoeuvre';
import { atDoorLane, doorBack, doorGone, doorReady, type Look } from './door';
import { standPose, type TryMerge } from './movePlan';
import { kindOf, legKind } from './vehicleKinds';
import { hasRoom } from './slots';
import { awayIfStuck } from './laneStands';
import { callTaxi, dropOff, isDropOff, pullOver, riderLost, sendAway, sendStraysAway, stopOnRoad, taxiArrive } from './kerbside';
import { feltPrices } from './economy';

const TINTS = 8;
const TRANSIT_FEEL = 0.64;
const HELD_LIMIT = 40;
/** Minutes' worth of charges that make staying home the price's doing, not the road's. */
const PRICED_AWAY = 6;
const MEMORY_NEW = 0.4;
/** Seconds a car waits for a pump when all four are busy. */
const PUMP_WAIT = 4;
/** Seconds a stopped car's stand-in is put back for when it could not set off (it tries again). */
const STAND_BACK = 3600;

export { kindOf } from './vehicleKinds';

export function newLeg(c: City, tour: Tour, out: boolean, pick: Choice): Leg {
  const [a, b] = out ? [tour.from, tour.to] : [tour.to, tour.from];
  const leg: Leg = {
    tour, out, mode: pick.mode, start: c.clock, free: freeSeconds(c, a, b) / c.weather.speed ** WEATHER_PATIENCE,
    drive: driveSeconds(c, a, b) / c.weather.speed ** WEATHER_PATIENCE, tag: -1, spot: pick.spot, tried: [], paid: 0,
    lines: pick.lines, done: false, target: b, heldAt: -1, from: null, to: null, leaving: null, tolls: 0, car: null, uid: -1, parked: null, slot: -1,
  };
  return leg;
}

/** Try to put a leg's car on the road. False: the entry is full, try again. */
function enter(c: City, leg: Leg, from: Access, to: Access): boolean {
  const tag = leg.tag >= 0 ? leg.tag : c.day.legs.push(leg) - 1;
  leg.tag = tag;
  const car = carById(c, leg.car);
  const look = lookOf(c, leg);
  const chain = leg.tour.chain;
  // A car in a space pulls out from its own slot, once its lane has a gap, and holds the lane while it does.
  // A car with none drawn comes out of the building's entrance the same way.
  const standing = pullingOut(leg);
  const out = standing && (standing.edge || standPose(c, standing)) ? standing : null;
  const base: SpawnRequest = { from: standing ? standingAccess(c, standing) : from, to, ...look, value: leg.tour.value, tag, ...(chain ? { driver: chain.household * 2 + chain.person } : {}) };
  const door = !out && !('gate' in base.from);
  // A non-gate departure is a handoff from a parked car or a recorded garage.
  if (door && !standing && !car?.garage) return false;
  let uid = -1;
  const tryMerge: TryMerge = (mergeFrom, lane, merge) => {
    uid = c.traffic.spawn({ ...base, from: mergeFrom, hold: Math.max(STEP, merge.seconds), pose: lane, mergeEnd: merge.end });
    return uid >= 0;
  };
  if (out && !readyAtEdge(c, out, base, tryMerge)) return false;
  if (door && !doorReady(c, leg, base, look, tryMerge)) return false;
  const hold = out ? out.edge?.hold ?? STEP : 0;
  // The played move out joins the lane where it chose (edge.from): the spawn stands just there.
  const at = out?.edge?.from ?? base.from;
  const pose = out?.edge?.lane;
  const req: SpawnRequest = { ...base, from: at, ...(hold > 0 ? { hold } : {}), ...(out?.edge && pose ? { pose } : {}) };
  if (uid < 0 && out && !crossClear(c, out)) return false;
  // Its way from the edge into the lane touches no other move under way (src/sim/sweeps.ts).
  if (uid < 0 && out?.edge?.join && (c.traffic.sweeps.hit(out.edge.join, 0, out.kind, out.uid) >= 0 || !c.traffic.sweeps.coming(out.edge.join, out.kind, out.blockUid))) return false;
  if (uid < 0 && door && leg.door?.join && (c.traffic.sweeps.hit(leg.door.join, 0, look.kind, leg.door.uid) >= 0 || !c.traffic.sweeps.coming(leg.door.join, look.kind))) return false;
  // A car that stood in its lane takes its stand-in's place (put back if it cannot set off yet).
  const stood = out?.blockUid !== undefined && out.blockUid >= 0 ? c.traffic.poseOf(out.blockUid) : null;
  // Its stand-in steps aside for the spawn, and goes back where it stood if the car cannot set off yet.
  const lifted = !!stood && !!out && c.traffic.lift(out.blockUid!);
  if (stood && out && !lifted) c.traffic.remove(out.blockUid!);
  const garage = door ? leg.door : undefined;
  const merge = (garage?.join ?? out?.edge?.join)?.end;
  const entry = {
    ...req, ...(garage ? { from: garage.from, hold: garage.hold, pose: garage.lane } : {}),
    ...(merge?.dir === 1 && merge.u > 0 ? { mergeEnd: merge } : {}),
  };
  if (uid < 0 && garage) {
    const next = c.traffic.entryPose(entry);
    if (!next || !atDoorLane(next, garage.lane)) return false;
  }
  if (uid < 0) uid = c.traffic.spawn(entry);
  if (out && lifted) { const back = c.traffic.settle(out.blockUid!, uid < 0); out.blockUid = back >= 0 ? back : undefined; }
  else if (out && stood) out.blockUid = uid < 0 && 'road' in req.from ? c.traffic.block({ ...req.from, ...(out.side ? { dir: out.side } : {}) }, STAND_BACK, 4, out.kind) : undefined;
  if (uid < 0) return false;
  leg.uid = uid;
  leg.moved = (leg.moved ?? 0) + movedSeconds(out, garage);
  if (out) { crossHold(c, out); pulledOut(c, uid, out, hold); c.traffic.sweeps.drop(out.uid); if (out.edge?.join) c.traffic.sweeps.put(-uid, out.edge.join, 0, out.kind, false, undefined, true); }
  if (door) doorGone(c, leg, uid, look);
  c.day.drawn[dayKindAt(c.clock)] += 1;
  releaseSpot(c, leg);
  if (car) { car.where = null; car.garage = car.garagePose = undefined; car.away = false; car.leg = leg; }
  return true;
}

/** The played move out of a space or a building's mouth and into the lane: its own seconds, not a wait. */
function movedSeconds(out: Standing | null, door: Leg['door']): number {
  if (door) return door.approach.seconds + door.hold;
  const edge = out?.edge;
  if (!edge) return 0;
  const hold = edge.hold ?? 0;
  const a = edge.approach, j = edge.join;
  // A move whose edge is already in the lane holds the lane from its slot: its hold has the way to the edge in it.
  const joined = !!a && !!j && j.frames[0] === a.frames[0] && j.frames[1] === a.frames[1];
  return hold + (a && !joined ? a.seconds : 0);
}

/** Leave by road; wait at the kerb when the road is full. */
export function drive(c: City, leg: Leg, from: Access | null, to: Access | null): void {
  if (leg.car !== null && leg.leaving === null) leg.leaving = carById(c, leg.car)?.where ?? null;
  if (!from || !to || !accessExists(c.net, from) || !accessExists(c.net, to)) { lose(c, leg); return; }
  leg.from = from;
  leg.to = to;
  if (enter(c, leg, from, to)) return;
  leg.heldAt = c.clock;
  c.day.waiting.push(leg);
}

function lose(c: City, leg: Leg): void {
  leg.done = true;
  scoreLost(c, leg, pointOf(c, leg.out ? leg.tour.from : leg.tour.to), 'gaveUp');
}

/** A car turning in, or leaving its slot for the lane edge, moves on by the step; the rest (a car waiting for a moving neighbour too) try every RETRY_EVERY. */
const onTheMove = (c: City, leg: Leg): boolean => {
  const e = pullingOut(leg);
  return !!leg.door || (!!e && (!!e.edge || (e.readyAt ?? -Infinity) >= c.clock - STEP));
};

/** How a leg's car looks: a household's own, or one picked by the tour. */
export function lookOf(c: City, leg: Leg): Look {
  const car = carById(c, leg.car);
  return car ? { kind: car.kind, tint: car.tint } : { kind: kindOf(leg.tour, leg.mode), tint: Math.floor(leg.tour.seed * TINTS * 97) % TINTS };
}

/** Cars held up at home or in a car park try again. A car already at the lane edge waits there for its gap. */
export function retryWaiting(c: City, all: boolean): void {
  if (c.day.waiting.length === 0) return;
  const still: Leg[] = [];
  for (const leg of c.day.waiting) {
    if (!all && !onTheMove(c, leg)) { still.push(leg); continue; }
    const ok = leg.from && leg.to && accessExists(c.net, leg.from) && accessExists(c.net, leg.to);
    if (!ok || (c.clock - leg.heldAt > HELD_LIMIT && !pullingOut(leg)?.edge)) {
      if (all && doorBack(c, leg, lookOf(c, leg))) { lose(c, leg); giveUpLeaving(c, leg); continue; }
      if (!leg.door && !all) { still.push(leg); continue; }
    }
    // Standing in its lane with no turn round that fits: it drives on the way it faces, out through a gate.
    if (ok && awayIfStuck(c, leg)) continue;
    if (ok && enter(c, leg, leg.from!, leg.to!)) continue;
    still.push(leg);
  }
  c.day.waiting = still;
}

/** A held car that gives up its trip goes back where it stood: into its slot, or back inside. */
function giveUpLeaving(c: City, leg: Leg): void {
  const e = pullingOut(leg);
  // A visitor's car (a lorry, a taxi) has nobody else to drive it: it tries again in a while.
  if (e) { backIn(c, e); leg.leaving = null; if (e.household === undefined) sendAway(c, e, leg.tour, HELD_LIMIT); return; }
  releaseSpot(c, leg);
}

function releaseSpot(c: City, leg: Leg): void {
  if (!leg.leaving) return;
  unstand(c, leg.leaving);
  leg.leaving = null;
}

/** Someone is ready to leave: choose how, and go. */
export function startTour(c: City, tour: Tour): void {
  const list = choices(c, tour, c.clock);
  const pick = pickMode(list, tour.seed);
  if (!pick) return;
  const leg = newLeg(c, tour, true, pick);
  const ch = tour.chain;
  if (ch && (pick.mode === 'car' || pick.mode === 'ride')) leg.car = ch.car; else if (ch) ch.car = null;
  if (ch) ch.now = tour.stop ?? 0;
  const dear = list.find((x) => x.mode === 'car')?.coins ?? 0;
  if (pick.mode !== 'car' && dear > 0) scorePricedOut(c, leg, dear);
  if (pick.mode === 'stay') { leg.done = true; if (ch) ch.now = ch.stops.length + 1; if (ch?.kind === 'weekend') return; if (dear * COST.minPerCoin < PRICED_AWAY) scoreLost(c, leg, pointOf(c, tour.from), 'stayed'); return; }
  if (pick.mode === 'transit' || pick.mode === 'walk') { offRoad(c, leg, pick); stayThere(c, leg, null, null); return; }
  if (pick.mode === 'taxi') {
    if (!callTaxi(c, leg)) lose(c, leg);
    return;
  }
  const go = refuel(c, leg);
  drive(c, go, carAt(c, go) ?? accessOf(c, go.tour.from), aimOf(c, go) ?? accessOf(c, go.tour.to));
}

/** A trip that isn't drawn: on foot, or a seat on a line. */
export function offRoad(c: City, leg: Leg, pick: Choice): void {
  leg.done = true;
  const feel = leg.mode === 'walk' ? Math.min(pick.seconds, leg.free) : pick.seconds * TRANSIT_FEEL;
  scoreTrip(c, leg, feel);
  if (leg.mode === 'walk') { scorePay(c, leg, 0); return; }
  board(c, leg, pick.lines);
  scorePay(c, leg, feltPrices(c).fare * pick.lines.length);
}

function board(c: City, leg: Leg, lines: readonly number[]): void {
  const s = c.day.stats;
  s.transit += 1;
  s.riders += TRIPS_PER_CAR;
  for (const id of lines) {
    const key = `${id}:${periodAt(c.clock)}`;
    s.lineLoad.set(key, (s.lineLoad.get(key) ?? 0) + 1);
    s.lineRiders.set(id, (s.lineRiders.get(id) ?? 0) + TRIPS_PER_CAR);
    bank(c, 'fares', feltPrices(c).fare * (has(c, 'tap') ? 1.2 : 1) * fareShare(c, id), pointOf(c, leg.out ? leg.tour.from : leg.tour.to));
  }
}

export function stayThere(c: City, leg: Leg, spot: Spot | null, from: Access | null): void {
  const t = leg.tour;
  if (t.purpose === 'through') return;
  if (t.chain) arrivedAt(c, leg);
  // A driver who stood in the lane for a gap across the road still stays as long once in.
  const wish = Math.max(c.clock + (leg.parked?.crossWait ?? 0) + t.stay, t.until ?? 0);
  const by = leaveBy(c, leg);
  const until = by === null ? wish : Math.min(wish, by);
  c.day.stays.push({ leg, until: Math.max(until, c.clock + 2), spot, from, parked: leg.parked });
}

/** The stay is over: home again, the way they came. */
export function leaveAll(c: City): void {
  const due = c.day.stays.filter((s) => s.until <= c.clock);
  if (due.length === 0) return;
  c.day.stays = c.day.stays.filter((s) => s.until > c.clock);
  for (const s of due) {
    // A household's day that ran past its last departure: no more stops, but the car still goes home by road.
    if (c.clock > lastDeparture(s.leg.tour) || !goOn(c, s)) goHome(c, s.leg, s.spot, s.from, s.parked);
  }
}

/** Where a car standing at `spot` (or held in the lane at `from`) sets off. */
export const startOf = (c: City, from: Access | null, spot: Spot | null, here: Place): Access | null =>
  (from && accessExists(c.net, from) ? from : spot && accessExists(c.net, spot.access) ? spot.access : accessOf(c, here));

function goHome(c: City, was: Leg, spot: Spot | null, from: Access | null, parked: Standing | null): void {
  const came = homeward(was);
  const t = came.tour;
  const base: Choice = { mode: came.mode, minutes: 0, seconds: 0, coins: 0, spot: null, lines: came.lines };
  const leg = newLeg(c, t, false, base);
  if (came.mode === 'walk') { offRoad(c, leg, { ...base, seconds: leg.free }); return; }
  if (came.mode === 'transit') { rideHome(c, leg, base); return; }
  if (came.mode === 'ride') { c.day.stats.transit += 1; board(c, leg, came.lines); }
  if (came.mode === 'taxi' && !parked) {
    if (!callTaxi(c, leg)) lose(c, leg);
    return;
  }
  const dest = chooseHome(c, t.from);
  leg.spot = dest;
  leg.leaving = parked;
  leg.car = was.car;
  const go = refuel(c, leg);
  const start = startOf(c, from, spot, t.to);
  drive(c, go, carAt(c, go) ?? start, (t.purpose === 'truck' || leg.mode === 'taxi' ? null : aimOf(c, go)) ?? accessOf(c, go === leg ? t.from : go.tour.to));
}

export const chooseHome = (c: City, p: Place): Spot | null => ('lot' in p ? chooseSpot(c, p, c.clock, true, []) : null);

function rideHome(c: City, leg: Leg, base: Choice): void {
  const ride = bestRide(c, pointOf(c, leg.tour.to), pointOf(c, leg.tour.from), periodAt(c.clock));
  if (ride) { offRoad(c, leg, { ...base, seconds: ride.seconds + ride.wait + ride.walk * COST.walkPerCell + ride.crowd, lines: ride.lines }); return; }
  const taxi: Leg = { ...leg, mode: 'taxi' };
  if (!callTaxi(c, taxi)) lose(c, taxi);
}

// ---------------------------------------------------------------- arriving

function remember(c: City, leg: Leg, seconds: number): void {
  const [a, b] = leg.out ? [leg.tour.from, leg.tour.to] : [leg.tour.to, leg.tour.from];
  const key = `${placeKey(a)}>${placeKey(b)}`;
  const was = c.memory.get(key);
  c.memory.set(key, was === undefined ? seconds : was * (1 - MEMORY_NEW) + seconds * MEMORY_NEW);
}

/** The trip is over: the car turns into the place it now stands in, or leaves the road where it is (a gate, a driveway, a car park). */
export function finish(c: City, leg: Leg, uid: number, into: Standing | null = null, hold?: number, blockAt?: Access): void {
  leg.done = true;
  if (into) turnIn(c, uid, into, hold, blockAt);
  else if ('gate' in leg.target) c.traffic.remove(uid);
  else { c.traffic.stop(uid); return; }
  endOfTrip(c, leg);
}

export function arrive(c: City, a: Arrival): void {
  const leg = c.day.legs[a.tag];
  if (a.tag < 0 || !leg || leg.done) { if (a.tag >= 0) c.traffic.stop(a.uid); return; }
  if (leg.tolls < a.tolls) { bank(c, c.prices.zone > 0 ? 'zone' : 'tolls', a.tolls - leg.tolls, a.at); leg.tolls = a.tolls; }
  if (queueAtPump(c, leg)) { waitAtPump(c, leg, a); return; }
  // A taxi drops its rider at the door like any taxi; only a household car stands at the gate for the school run.
  if (isDropOff(leg) && leg.mode !== 'taxi') { dropOff(c, leg, a); return; }
  if (leg.mode === 'taxi' && 'lot' in leg.target) { taxiArrive(c, leg, a); return; }
  if (intoPortYard(c, leg)) { driveIntoPort(c, leg, a); return; }
  const drivesIn = 'gate' in leg.target || leg.mode === 'taxi';
  if (drivesIn) { completeTrip(c, leg, a); finish(c, leg, a.uid); if (leg.out) stayThere(c, leg, null, accessOf(c, leg.target)); return; }
  if (leg.spot && hasRoom(c, leg.spot, leg, legKind(c, leg))) {
    if (dodges(c, leg, leg.spot)) { doublePark(c, leg, a, a.at); return; }
    // Free spaces only on the far kerb: a driver goes round (turns round where it may) and parks from that side.
    if (!farSideOnly(c, leg, leg.spot, a)) { park(c, leg, a, leg.spot); return; }
    if (!leg.wentRound) {
      leg.wentRound = true;
      if (c.traffic.redirect(a.uid, aimAt(c, leg, leg.spot))) return;
    }
    // Still no usable slot on this side. Continue the search without creating a parked car.

  }
  if (leg.spot) leg.tried.push(leg.spot.key);
  const next = leg.tried.length < SEARCH_TRIES ? chooseSpot(c, leg.target, c.clock, !leg.out, leg.tried) : null;
  if (next && c.traffic.redirect(a.uid, aimAt(c, leg, next))) { leg.spot = next; return; }
  noSpace(c, leg, a);
}

/** Door to door, waiting at home for a gap included; the car's own moves out of its space are driving, not delay. */
export function completeTrip(c: City, leg: Leg, a: Arrival): number {
  if (leg.tour.deadhead) return 0;
  const seconds = Math.max(0, c.clock - leg.start - (leg.moved ?? 0));
  scoreTrip(c, leg, seconds);
  remember(c, leg, seconds);
  const coins = a.tolls;
  if (leg.mode === 'taxi' || 'gate' in leg.target) scorePay(c, leg, coins);
  return coins;
}

/** A kerb or street place on a two-way road whose free spaces are all across the road from the arriving car. */
function farSideOnly(c: City, leg: Leg, spot: Spot, a: Arrival): boolean {
  if (spot.kind !== 'kerb' && spot.kind !== 'street') return false;
  const road = c.net.roads.find((r) => r.id === spot.id);
  return !!road && !road.oneWay && arrivalSlot(c, leg, spot, c.traffic.poseOf(a.uid)) < 0;
}

function park(c: City, leg: Leg, a: Arrival, spot: Spot): void {
  const coins = completeTrip(c, leg, a);
  // Every visitor stands where it parked, in sight: nobody drives into a building.
  const closed = leg.car === null && !leg.tour.chain && c.clock >= WEEKEND_AT - STEP / 2 && c.clock < NIGHT_END;
  leg.parked = standHere(c, leg, a, spot, true, undefined, arrivalSlot(c, leg, spot, c.traffic.poseOf(a.uid)));
  finish(c, leg, a.uid, leg.parked);
  if (spot.kind === 'street') streetFine(c, leg, a.at);
  const price = priceAt(c, spot, c.clock, !leg.out);
  if (price > 0) bank(c, 'parking', price, spot.at);
  if (!leg.out && price > 0) scoreHomeCharge(c, leg, price); else scorePay(c, leg, coins + price);
  const lot = 'lot' in leg.target ? lotById(c, leg.target.lot) : undefined;
  if (leg.mode === 'ride' && leg.out && !closed) { board(c, leg, leg.lines); scoreParking(c, leg, 'ok', 0); stayThere(c, leg, spot, null); return; }
  scoreParking(c, leg, isLegal(spot) ? 'ok' : 'illegal', lot && isLegal(spot) ? walkCells(lot, spot) : 0);
  // One who came after closing sets off again at once (its stay is over), by road like the rest.
  if (leg.out) stayThere(c, leg, spot, null);
}


/**
 * A lorry for the port drives in at its gate to load in the yard, as at a real port: it never parks in the staff's
 * spaces or turns round in the port street's dead end, where a lorry cannot turn (deadlock guard, Saffron seed 3).
 */
function intoPortYard(c: City, leg: Leg): boolean {
  const lot = 'lot' in leg.target ? lotById(c, leg.target.lot) : undefined;
  return leg.tour.purpose === 'truck' && lot?.kind === 'port';
}

/** In at the port's gate: the trip is done; its way back sets off from the gate, out along the lane (no turn round). */
function driveIntoPort(c: City, leg: Leg, a: Arrival): void {
  completeTrip(c, leg, a);
  leg.done = true;
  c.traffic.remove(a.uid);
  endOfTrip(c, leg);
  if (leg.out) stayThere(c, leg, null, accessOf(c, leg.target));
}

/** Why pay, when nobody looks? */
function dodges(c: City, leg: Leg, spot: Spot): boolean {
  if (c.year < DODGE.year || leg.mode === 'ride') return false;
  const price = priceAt(c, spot, c.clock, !leg.out);
  return price > 0 && c.dice.next() < daring(c) * Math.min(DODGE.max, price * DODGE.perCoin);
}

/** Every place was full: double-park if they dare, or give the trip up. */
function noSpace(c: City, leg: Leg, a: Arrival): void {
  const at: Pt = a.at;
  const rough = roughSpot(c, leg.target, leg.tried);
  if (rough && c.traffic.redirect(a.uid, aimAt(c, leg, rough))) { leg.spot = rough; return; }
  if (leg.tour.purpose === 'truck' || c.dice.next() < daring(c) || !leg.out) { doublePark(c, leg, a, at); return; }
  scoreParking(c, leg, 'none', 0);
  const where = homeOf(leg.tour);
  const home = accessOf(c, where);
  const back: Choice = { mode: 'car', minutes: 0, seconds: 0, coins: 0, spot: chooseHome(c, where), lines: [] };
  if (home && c.traffic.redirect(a.uid, back.spot?.access ?? home)) {
    const leg2 = newLeg(c, homeward(leg).tour, false, back);
    leg2.car = leg.car;
    leg2.uid = leg.uid;
    if (leg.tour.chain) leg.tour.chain.now = leg.tour.chain.stops.length;
    leg2.tag = leg.tag;
    leg2.tolls = leg.tolls;
    leg.done = true;
    c.day.legs[leg.tag] = leg2;
    return;
  }
  doublePark(c, leg, a, at);
}

function doublePark(c: City, leg: Leg, a: Arrival, at: Pt): void {
  completeTrip(c, leg, a);
  scoreParking(c, leg, 'illegal', 0);
  c.day.stats.doubled += 1;
  const from = leg.spot ? stoppedAt(c, leg.spot, at) : accessOf(c, leg.target);
  const secs = DOUBLE_PARK_SECONDS * (has(c, 'tow') ? 0.45 : 1);
  // The car itself stops in the lane, blocking it, then edges onto the shoulder: the same car, never a stand-in.
  const road = from && 'road' in from && accessExists(c.net, from) ? from : null;
  leg.parked = road ? standHere(c, leg, a, doubleSpot(c, road.road), false, road.s) : null;
  stopOnRoad(c, leg.parked, c.traffic.poseOf(a.uid), false);
  finish(c, leg, a.uid, leg.parked, secs, road ?? undefined);
  if (c.prices.fine > 0 && c.dice.chance(catchChance(c))) {
    bank(c, 'fines', feltPrices(c).fine, at);
    scoreFine(c, leg, at, feltPrices(c).fine);
    emit(c, { t: 'fine', at, amount: c.prices.fine });
  }
  if (leg.out) stayThere(c, leg, null, from);
}

export function gaveUp(c: City, a: Arrival): void {
  const leg = c.day.legs[a.tag];
  if (a.tag < 0 || !leg || leg.done) return;
  leg.done = true;
  riderLost(c, leg, a.at);
  // It pulls onto the shoulder where it is; a household car is driven home from there, anybody else's drives off.
  const over = pullOver(c, leg, a);
  const car = carById(c, leg.car);
  if (car && over && leg.tour.chain) leg.tour.chain.now = leg.tour.chain.stops.length;
  if (over && leg.car === null) sendAway(c, over.e, leg.tour, DOUBLE_PARK_SECONDS);
  emit(c, { t: 'gaveUp', at: a.at });
  scoreLost(c, leg, a.at, 'gaveUp');
}

/** The car stops here: a household's keeps its own uid and look, anybody else's stands under its traffic uid. */
export function standHere(c: City, leg: Leg, a: Arrival, spot: Spot | null, counted: boolean, at?: number, slot?: number): Standing | null {
  if (!spot) return null;
  const car = carById(c, leg.car);
  if (car) return standCar(c, car, spot, counted, at, slot);
  return stand(c, spot, { uid: a.uid, tint: Math.floor(leg.tour.seed * TINTS * 97) % TINTS, kind: kindOf(leg.tour, leg.mode) }, counted, at, slot);
}

/** Every pump is busy: the car waits in the lane, and the queue stands on the road. */
function waitAtPump(c: City, leg: Leg, a: Arrival): void {
  completeTrip(c, leg, a);
  scoreParking(c, leg, 'ok', 0);
  const from = leg.spot?.access ?? accessOf(c, leg.target);
  const road = from && 'road' in from && accessExists(c.net, from) ? from : null;
  leg.parked = road ? standHere(c, leg, a, doubleSpot(c, road.road), false, road.s) : null;
  stopOnRoad(c, leg.parked, c.traffic.poseOf(a.uid), false);
  finish(c, leg, a.uid, leg.parked, PUMP_WAIT, road ?? undefined);
  arrivedAt(c, leg);
  c.day.stays.push({ leg, until: c.clock + leg.tour.stay + PUMP_WAIT, spot: null, from, parked: leg.parked });
}

/**
 * Midnight after the workday: every visitor still standing somewhere sets off now, by road (one held at a full
 * exit keeps waiting for its gap). Household cars are already on their way home.
 */
export function closeWorkday(c: City): void {
  const like = c.day.plan[0];
  if (like) sendStraysAway(c, like);
  c.day.stays = c.day.stays.map((s) => (s.leg.car !== null || s.leg.tour.chain ? s : { ...s, until: Math.min(s.until, c.clock) }));
}
