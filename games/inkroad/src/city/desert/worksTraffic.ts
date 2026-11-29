import { fullLook, tintOf } from '../../sim/worksLook';
import type { Hours, Id, Pt, VehicleKind } from '../../sim/types';
import { worksRun } from './worksDeliveries';
import { portLinked } from './census';
import { portDeliveries } from '../build/deliveries';
import { clockAt, dayKindAt } from '../clock';
import { createDice, mixSeed } from '../rng';
import type { City } from '../state';
import { placeOnSand, sendIn } from './sandDrive';
import { bayLines, bayOf, isBay } from './siteYard';
import type { SandState, WorksTrip } from './sandTypes';
import { netKey, sandOf, travelSeconds, wayTo } from './sandWay';

/**
 * The works' timetable (the owner: "Buses with workers will come every morning, and all the construction vehicles
 * will also come from the highway"): each workday an early shift of buses in and home in the evening, and a steady
 * stream of lorries by day, to the port works and to every Council site the builders are on.
 */
const KIN = 931;
const TINTS = 8;
/** Seconds of clock between two vehicles setting off, at least (a bus's length at the sand's pace). */
const GATE_GAP = 2.2;
/** Seconds of clock a vehicle stays at its site, at least. */
const MIN_STAY = 3;

/** A works site today and which of the works' vehicles go to it (`port`: the open port's users, before its street). */
export interface WorksSite { readonly site: Id; readonly buses: boolean; readonly lorries: boolean; readonly port?: boolean }

/**
 * Sites with works today: while the port is being built, its buses go to the bus line beside its gate and its lorries
 * to the delivery spot on the gate's other side. The Council's sites have no vehicles of their own: their few
 * builders come with the port's crews and walk (nothing stands far from where its people or goods are).
 */
export function worksSites(c: City): readonly WorksSite[] {
  const port = portBySand(c);
  if (!worksRun(c)) return port ? [port] : [];
  return c.lots.filter((l) => isBay(l)).flatMap((l) => {
    const b = bayOf(c, l.id);
    return b ? [{ site: l.id, buses: b.bus, lorries: !b.bus }] : [];
  });
}

/** The open port while no street reaches its gate: its users come over the sand from the nearest street's end. */
function portBySand(c: City): WorksSite | null {
  const g = c.def.growth;
  const port = g?.works.routine.bySand ? c.lots.find((l) => l.name === g.works.lot) : undefined;
  if (!port || port.level === 0 || port.look === 'portworks' || portLinked(c)) return null;
  return wayTo(c, port.id) ? { site: port.id, buses: false, lorries: false, port: true } : null;
}

/** The port's users over the sand today: each is set down at its gate and drives back the way it came. */
function portTrips(c: City, w: WorksSite, d: ReturnType<typeof createDice>, travel: number): WorksTrip[] {
  const by = c.def.growth!.works.routine.bySand!;
  const n = Math.round(by.perHour * (by.hours[1] - by.hours[0]));
  return Array.from({ length: n }, () => hourIn(d, by.hours)).sort((p, q) => p - q).map((h) => {
    const at = clockAt(h, 'work');
    const kind: VehicleKind = d.next() < by.taxis ? 'taxi' : 'car';
    return { kind, at, go: at - travel, leave: at + MIN_STAY, site: w.site, tint: Math.floor(d.next() * TINTS) };
  });
}

const hourIn = (d: ReturnType<typeof createDice>, h: Hours): number => h[0] + (h[1] - h[0]) * d.next();

/** One site's trips today. */
function tripsFor(c: City, w: WorksSite, d: ReturnType<typeof createDice>): WorksTrip[] {
  const site = w.site;
  const r = c.def.growth!.works.routine;
  const way = wayTo(c, site);
  const travel = way ? travelSeconds(way) : 0;
  if (w.port) return portTrips(c, w, d, travel);
  const out: WorksTrip[] = [];
  const add = (kind: VehicleKind, inH: number, outH: number): void => {
    const at = clockAt(inH, 'work');
    out.push({ kind, at, go: at - travel, leave: Math.max(at + MIN_STAY, clockAt(outH, 'work')), site, tint: Math.floor(d.next() * TINTS) });
  };
  const buses = w.buses ? busesToday(c) : 0;
  // The bus first in stands at the front of the bus bay and is the first away (they leave in the order they came).
  const ins = Array.from({ length: buses }, () => hourIn(d, r.buses.arrive)).sort((p, q) => p - q);
  const outs = Array.from({ length: buses }, () => hourIn(d, r.buses.leave)).sort((p, q) => p - q);
  ins.forEach((h, i) => add(r.buses.kind, h, outs[i]!));
  // The port's lorries are its site's deliveries today (src/city/build): each stands while its load is handled.
  if (w.lorries) for (const x of portDeliveries(c)) {
    // It may come until the buses leave; at its stand it stays its handler's time (sandDrive.ts handleOn).
    const leave = Math.max(x.due + MIN_STAY, clockAt(r.buses.leave[0], 'work'));
    d.next(); // the paint's old draw, kept so the rest of the day's dice fall as before
    out.push({ kind: 'truck', at: x.due, go: x.due - travel, leave, site, tint: tintOf(fullLook(x.load.kind)), cargo: x.id });
  }
  return out;
}


/** Today's ways over the sand to every works site (their centre lines): the scenery keeps off them. */
export function sandWaysView(c: City): readonly (readonly Pt[])[] {
  return worksSites(c).flatMap((s) => { const w = wayTo(c, s.site); const b = bayOf(c, s.site); return [...(w ? [w.sand] : []), ...(b ? bayLines(b) : [])]; });
}

/**
 * The early shift's buses: the crews the works need today that the camp does not house, 45 a bus. Before the camp
 * (chain step 1a) every worker rides two hours each way from the capital; once it stands its crews walk across the street.
 */
export function busesToday(c: City): number {
  const g = c.def.growth!;
  const at = c.year === 1 ? c.season : g.works.crew.length - 1;
  const crew = g.works.crew[at] ?? 0;
  const camp = c.lots.some((l) => l.need === 'camp' && l.level > 0) ? g.works.camp[at] ?? 0 : 0;
  return Math.min(busStands(c), Math.ceil(Math.max(0, crew - camp) / g.works.routine.seats));
}

/** The bus line's stands: no more buses come than can stand there (the rest of the crew waits for the camp). */
function busStands(c: City): number {
  const line = c.lots.filter((l) => isBay(l)).map((l) => bayOf(c, l.id)).find((b) => b?.bus);
  return line ? line.stands.length : Infinity;
}

/** Dawn of a workday: today's works timetable, in order of arrival at the gate. */
export function planWorks(c: City): void {
  const st = sandOf(c);
  st.plan = [];
  st.dawn = c.clock;
  st.next = 0;
  st.workers = 0;
  st.vehicles = 0;
  st.lorries = 0;
  const d = createDice(mixSeed(c.seed, KIN, c.year * 4 + c.season));
  for (const s of worksSites(c)) st.plan.push(...tripsFor(c, s, d));
  st.plan = spaced(st.plan, -Infinity);
  st.planNet = netKey(c);
}

/** Trips in order of setting off, each at least a gate's gap after the one before (from `last`). */
function spaced(trips: readonly WorksTrip[], last: number): WorksTrip[] {
  return [...trips].sort((a, b) => a.go - b.go).map((t) => { const go = Math.max(t.go, last + GATE_GAP); last = go; return { ...t, go }; });
}

/** The roads changed since the plan was timed (a new street): the trips not yet set off are timed for their new ways. */
function retime(c: City, st: SandState): void {
  if (st.planNet === netKey(c)) return;
  st.planNet = netKey(c);
  const rest = st.plan.slice(st.next).map((t) => { const w = wayTo(c, t.site); return { ...t, go: t.at - (w ? travelSeconds(w) : 0) }; });
  st.plan = [...st.plan.slice(0, st.next), ...spaced(rest, st.next > 0 ? st.plan[st.next - 1]!.go : -Infinity)];
}

/** Seconds late past which a trip starts on the sand rather than at the gate. */
const LATE = 0.5;
/** Px/s a works vehicle makes on the road from the gate, starts and the lane's end included (measured, about 36). */
const ROAD_PACE = 40;
const roadSeconds = (c: City, t: WorksTrip): number => (wayTo(c, t.site)?.roadPx ?? 0) / ROAD_PACE;

/** Works vehicles whose hour has come drive in at the gate (one that finds no room tries again next step). */
export function departWorks(c: City): void {
  const st = c.sand;
  if (!st || dayKindAt(c.clock) !== 'work') return;
  retime(c, st);
  while (st.next < st.plan.length && st.plan[st.next]!.go <= c.clock) {
    const trip = st.plan[st.next]!;
    // A trip whose day is over by the time it could set off is not made (nothing arrives for the night).
    if (trip.leave <= c.clock) { st.next += 1; continue; }
    // The morning was under way before the curtain rose: an early bus is already out on the sand.
    // Only a trip due before the day opened is already out there; one held up later waits at the gate (no pop-ups).
    // A trip due out before dawn is on its way when the day opens (on the sand, at its start if it was still on the road).
    const late = Math.max(0, c.clock - trip.go - roadSeconds(c, trip));
    const under = trip.go < (st.dawn ?? 0) - LATE;
    if (under ? !placeOnSand(c, trip, late) : !sendIn(c, trip)) return;
    st.next += 1;
  }
}
