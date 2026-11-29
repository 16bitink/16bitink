import type { Played } from './vehicle/played';
/**
 * The two contracts inside the simulation:
 *   Network: the road graph as immutable values (src/sim/network*.ts)
 *   Traffic: the cars on it (src/sim/traffic*.ts)
 * src/city decides who drives, where they park and what it costs; Traffic only
 * moves what it is given and measures it.
 */
import type { CarState } from './vehicle/bicycle';
import type { Body } from './vehicleSize';
import type {
  CarsView, Cell, CellRect, Control, Id, Junction, JunctionStats, LaneStats, Level, Link, Movement, Pt, Road, RoadDef, RoadStats, RoadType, Terrain, VehicleKind,
} from './types';

// ---------------------------------------------------------------- network

export interface Network {
  readonly version: number;
  readonly width: number; // cells
  readonly height: number;
  readonly terrain: readonly (readonly Terrain[])[];
  readonly roads: readonly Road[];
  readonly links: readonly Link[];
  readonly junctions: readonly Junction[];
  readonly gates?: readonly { readonly id: string; readonly cell: readonly [number, number] }[];
  /** Next free id (nodes and roads share the counter). */
  readonly nextId?: number;
}

export interface RoadPlan {
  readonly ok: boolean;
  readonly why?: string;
  readonly cells: readonly Cell[];
  readonly line: readonly Pt[];
  readonly type: RoadType;
  readonly oneWay: boolean;
  readonly level: Level;
  readonly cellsOnWater: number;
  readonly length: number; // cells (diagonal = 1.4)
  /** Existing roads it will cut into two (a new junction appears). */
  readonly splits: readonly Id[];
  /** With a refusal: what is in the way. */
  readonly at?: CellRect;
}

/**
 * network.ts exports (all pure; each change returns a new Network with version + 1; ids of untouched
 * roads, links and junctions never change):
 *
 *   createNetwork(map: readonly string[], roads: readonly RoadDef[], gates): Network
 *   planRoad(net, cells, type, { oneWay, blocked }): RoadPlan        // blocked(cell): true where lots or car parks stand
 *   addRoad(net, plan, { fixed? }): Network
 *   removeRoad(net, id): Network                                      // heals: a two-arm junction without a control becomes a bend
 *   setRoad(net, id, patch: Partial<Pick<Road, 'type'|'busLane'|'kerb'|'toll'|'truckBan'|'works'|'nightWorks'|'oneWay'>>): Network
 *   setControl(net, node, control): Network
 *   setSplit(net, node, split): Network
 *   planFlyover(net, node, fromRoad, toRoad, level): RoadPlan & { ramps }   // leaves fromRoad ~3 cells before the node, joins toRoad ~3 cells after
 *   addFlyover(net, plan): Network
 *   nearestAccess(net, rect): { road, s } | null                      // driveway for a block; never a highway, flyover or bridge
 *   junctionAt(net, cell), roadAt(net, cell)
 */
export interface NetworkApi {
  createNetwork(map: readonly string[], roads: readonly RoadDef[], gates: readonly { id: string; cell: readonly [number, number] }[]): Network;
}

// ---------------------------------------------------------------- traffic

/** A place on a road where cars enter and leave: a driveway, a car park, a kerb bay, or a map gate (gate node id). */
/** A place on a road (`dir`: only the lanes running with the road's line, 1, or against it, -1), or a gate. */
/** `offRoad`: the place is off the road (a driveway, a lot, a gate): the driver slows for it from the turn before its road. `lead`: px before `s` (along the lane it comes by) where a driver stops to turn off there (a car-park gate needs room to swing in). */
export type Access = { readonly road: Id; readonly s: number; readonly dir?: 1 | -1; readonly lead?: number; readonly offRoad?: boolean; /** Its space is on the left kerb of a one-way road: the car keeps to the leftmost lane there. */ readonly left?: boolean } | { readonly gate: Id };

export interface SpawnRequest {
  readonly from: Access;
  readonly to: Access;
  readonly kind: VehicleKind;
  readonly tint?: number;
  /** A resident keeps the same driving preferences across trips. */
  readonly driver?: number;
  /** Money the driver would pay to save one second (tolls in routing). */
  readonly value: number;
  /** Opaque to Traffic; comes back on the arrival. */
  readonly tag: number;
  /**
   * Pulling out of a space: the car enters only where its lane has a gap (no car close upstream, the point not
   * held), then stands there holding the lane (state 4) for this many seconds before it drives off.
   */
  readonly hold?: number;
  /** Where the car is drawn when it appears (the end of its played move out, the body's middle): it goes on from there. */
  readonly pose?: LanePose;
  /** State at the end of the played merge, applied when its lane hold ends. */
  readonly mergeEnd?: CarState;
}

/** Where a car stands in its lane: plan px and heading (radians, 0 = east, clockwise). */
/** `v`: the drawn car's speed there (px/s), when it is moving (a manoeuvre starts from it, never from a standstill it never reached). */
export interface LanePose { readonly x: number; readonly y: number; readonly a: number; readonly v?: number; /** Its acceleration (px/s²) then. */ readonly acc?: number; /** Its road-wheel angle (rad) then. */ readonly delta?: number }

export interface Arrival { readonly uid: number; readonly slot: number; readonly tag: number; readonly seconds: number; readonly waited: number; readonly tolls: number; readonly at: Pt; /** Heading where it was last drawn. */ readonly a?: number }

export interface Trip { readonly seconds: number; readonly toll: number; readonly reachable: boolean; readonly viaRoads?: readonly Id[] }

export interface Traffic {
  readonly cars: CarsView;
  readonly active: number;
  /** Swap the network between or during days. Cars on removed roads are re-routed or sent home; none may end up off the road. */
  setNetwork(net: Network): void;
  /** Price now charged at each tolled road, and capacity factors from weather or incidents (1 = normal). */
  /** `courtesy`: the city's share of drivers who let a waiting car out (src/sim/courtesy.ts). */
  setConditions(c: { readonly tollNow: number; readonly speed: number; readonly trucksAllowed: boolean; readonly courtesy?: number }): void;
  /** -1 when the entry is full or the cap is reached (the city retries or counts it as held up at home). */
  spawn(r: SpawnRequest): number;
  /** Send a car that has just arrived (and waits at its destination for at most one step) somewhere else: the search for a space. */
  redirect(uid: number, to: Access): boolean;
  /** Take an arrived car off the road (it parked, or left by a gate). */
  remove(uid: number): void;
  /** Take a stand-in off its lane for a moment (a pull-out that may not get away), keeping where it stood. False: none. */
  lift(uid: number): boolean;
  /** A lifted stand-in goes back exactly where it stood (`back`): its new uid, or -1 (gone). */
  settle(uid: number, back: boolean): number;
  /** An arrived car turns into its space: it holds its lane where it stopped (state 4) for `seconds`, then is gone. False: no such car. */
  park(uid: number, seconds: number): boolean;
  /** Leave the same vehicle visibly stopped at its last drawn pose. */
  stop(uid: number): void;
  /** The drawn frames of a car through the last step (x, y, heading each, SUB + 1 of them), or null. */
  framesOf(uid: number): Float64Array | null;
  /** Where a car on the road stands now, or null. */
  poseOf(uid: number): LanePose | null;
  /** Where `spawn(r)` would put a car leaving a space (its kerb lane at r.from), without making it; null from a gate or with no way. */
  entryPose(r: SpawnRequest): LanePose | null;
  /** Double-parked or broken down: the lane is blocked there for `seconds`. Gone when the time is up. */
  block(at: Access, seconds: number, state: 2 | 3 | 4, kind?: VehicleKind): number;
  /** Turning across the far side of a road at `at` (the car heading `heading`): seconds until its other-way lanes have a `gap`-second gap. */
  gapAcross(at: Access, heading: number, gap: number, waiter?: number): number;
  /** Where the cars standing in places are (the city's): a turn round on the road is planned clear of them too. */
  setParked(bodies: (x0: number, y0: number, x1: number, y1: number) => readonly Body[]): void;
  /** Would a bus or lorry turning at a junction hit a car standing here (src/sim/turnSweeps.ts)? Slots there are never used. */
  onTurnPath?(b: Body): boolean;
  /** Its own lanes at `at`: clear of bodies from `back` px behind to `ahead` px past, nobody arriving within `seconds` (a pull-out's lane time). */
  laneClear(at: Access, heading: number, back: number, ahead: number, seconds: number, waiter?: number, waited?: number): boolean;
  /** Someone turning round at the dead end its lanes at `at` start from, or let into them from there (a join at a street's end waits). */
  turningAt(at: Access): boolean;
  /** Let nobody new onto the turn round there for `seconds` (a lorry joining the street's end goes next). */
  shutTurn(at: Access, seconds: number): void;
  /**
   * A car waits to come out at `at` (heading `heading`, crossing the far lanes or not) and has waited `waited` s: a
   * courteous driver coming stops for it; its gap may ask firmer braking of the others the longer it waits (src/sim/courtesy.ts).
   */
  waiting(uid: number, at: Access, heading: number, cross: boolean, waited: number, back?: number): void;
  /** Every move played off the lanes, over time (src/sim/sweeps.ts): put one, drop one, and check a new one against them (`delay` s from now). */
  readonly sweeps: MoveSweeps;
  /** Holds those other-way lanes at `at` for `seconds` (the body is in them). Returns how many lanes. */
  /** Holds the far lanes; returns how many could not be held yet (a car there or one that cannot stop). */
  holdAcross(at: Access, heading: number, seconds: number): number;
  /** Buses, trams and school buses: drive the stops in a loop, pausing `dwell` at each. Returns a handle. */
  addService(r: { readonly stops: readonly Access[]; readonly kind: VehicleKind; readonly dwell: number; readonly vehicles: number; readonly tag: number }): number;
  removeService(id: number): void;
  /** Mean seconds for one lap over the last day, for waits and crowding. */
  serviceLap(id: number): number;
  /** Expected trip by the current travel-time fields (cheap: cached per destination node). */
  estimate(from: Access, to: Access, value: number): Trip;
  step(): void; // STEP seconds
  drainArrivals(): Arrival[];
  drainGaveUp(): Arrival[];
  drainHonks(): Pt[];
  movements(node: Id): readonly Movement[];
  roadStats(road: Id): RoadStats;
  laneStats(road: Id): readonly LaneStats[];
  junctionStats(node: Id): JunctionStats;
  /** uids now on the road, for `trace`. */
  carsOn(road: Id): readonly number[];
  routeOf(uid: number): { readonly tag: number; readonly seconds: number; readonly waited: number } | null;
  /** Start or finish measurements, optionally preserving the live traffic. */
  startDay(keepCars?: boolean): void;
  endDay(keepCars?: boolean): void;
}

/** The sweeps as the city sees them: times are seconds from now. Ids: the city's car uids (positive). */
export interface MoveSweeps {
  /** `next`: the move it makes after it has waited (reserved whatever the time). `ahead`: moving cars keep out of where it will still pass (a move on the road). */
  put(id: number, m: Played, delay: number, kind: VehicleKind, hold: boolean, next?: Played, ahead?: boolean): void;
  drop(id: number): void;
  /** Could every moving car near still stop short of this move (from now)? `self`: its own traffic uid, if it has one. */
  coming(m: Played, kind: VehicleKind, self?: number): boolean;
  /** The id of a move the new one would touch, or -1. */
  hit(m: Played, delay: number, kind: VehicleKind, self: number, hold?: boolean, reserve?: boolean): number;
}

/** traffic.ts exports createTraffic(net: Network, seed: number): Traffic */
export type { Control };
