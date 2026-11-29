import type { Hours, Id, Pt, VehicleKind } from '../../sim/types';
import { clockAt, dayKindAt } from '../clock';
import { createDice, mixSeed } from '../rng';
import type { City } from '../state';
import { placeOnSand, sendIn } from './sandDrive';
import { hasYard } from './siteYard';
import type { WorksTrip } from './sandTypes';
import { sandOf, travelSeconds, wayTo } from './sandWay';

/**
 * The works' timetable (the owner: "Buses with workers will come every morning, and all the construction vehicles
 * will also come from the highway"): each workday an early shift of buses in and home in the evening, and a steady
 * stream of lorries by day, to the port works and to every Council site the builders are on.
 */
const KIN = 931;
const TINTS = 8;
/** A Council site's builders a day: one bus, and lorries this share of the port works' stream. */
const BUILDERS = { buses: 1, lorries: 0.25 } as const;
/** Seconds of clock between two vehicles setting off, at least (a bus's length at the sand's pace). */
const GATE_GAP = 2.2;
/** Seconds of clock a vehicle stays at its site, at least. */
const MIN_STAY = 3;

/** Sites with works today: the port while it is being built, and the Council's announced sites. */
export function worksSites(c: City): readonly { readonly site: Id; readonly share: number }[] {
  const g = c.def.growth;
  if (!g) return [];
  const port = c.lots.find((l) => l.name === g.works.lot);
  // The port's vehicles park in its works yard beside it when it has one (never over the works' picture).
  const yard = c.lots.find((l) => l.look === 'worksyard');
  const out: { site: Id; share: number }[] = port && c.year < g.works.opens + 1 && port.look === 'portworks' ? [{ site: (yard ?? port).id, share: 1 }] : [];
  // A Council site its builders' vehicles can drive round and stand in (an empty lot big enough for a yard's loop);
  // a small one's few builders come on foot from the camp (no vehicle ever stands queued on the sand).
  for (const l of c.lots) if (l.builder === 'council' && l.level === 0 && l.opensYear === c.year + 1 && hasYard(l)) out.push({ site: l.id, share: BUILDERS.lorries });
  return out;
}

const hourIn = (d: ReturnType<typeof createDice>, h: Hours): number => h[0] + (h[1] - h[0]) * d.next();

/** One site's trips today. */
function tripsFor(c: City, site: Id, share: number, d: ReturnType<typeof createDice>): WorksTrip[] {
  const r = c.def.growth!.works.routine;
  const way = wayTo(c, site);
  const travel = way ? travelSeconds(way) : 0;
  const out: WorksTrip[] = [];
  const add = (kind: VehicleKind, inH: number, outH: number): void => {
    const at = clockAt(inH, 'work');
    out.push({ kind, at, go: at - travel, leave: Math.max(at + MIN_STAY, clockAt(outH, 'work')), site, tint: Math.floor(d.next() * TINTS) });
  };
  const buses = share >= 1 ? busesToday(c) : BUILDERS.buses;
  // The bus first in stands at the front of the bus bay and is the first away (they leave in the order they came).
  const ins = Array.from({ length: buses }, () => hourIn(d, r.buses.arrive)).sort((p, q) => p - q);
  const outs = Array.from({ length: buses }, () => hourIn(d, r.buses.leave)).sort((p, q) => p - q);
  ins.forEach((h, i) => add(r.buses.kind, h, outs[i]!));
  const hours = r.lorries.hours[1] - r.lorries.hours[0];
  const lorries = Math.round(r.lorries.perHour * hours * share);
  for (let i = 0; i < lorries; i++) {
    const at = r.lorries.hours[0] + (hours * (i + d.next())) / Math.max(1, lorries);
    add('truck', at, Math.min(r.lorries.hours[1] + 1, at + hourIn(d, r.lorries.stay)));
  }
  return out;
}

/** Today's ways over the sand to every works site (their centre lines): the scenery keeps off them. */
export function sandWaysView(c: City): readonly (readonly Pt[])[] {
  return worksSites(c).flatMap((s) => { const w = wayTo(c, s.site); return w ? [w.sand] : []; });
}

/** The early shift's buses: fewer as the camp beside the works fills (its workers walk to the site). */
export function busesToday(c: City): number {
  const g = c.def.growth!;
  const camp = g.works.camp[c.year === 1 ? c.season : g.works.camp.length - 1] ?? 0;
  const crew = g.works.routine.buses.count * g.works.routine.seats;
  return Math.max(1, Math.round((crew - camp * 0.5) / g.works.routine.seats));
}

/** Dawn of a workday: today's works timetable, in order of arrival at the gate. */
export function planWorks(c: City): void {
  const st = sandOf(c);
  st.plan = [];
  st.dawn = c.clock;
  st.next = 0;
  st.workers = 0;
  st.vehicles = 0;
  const d = createDice(mixSeed(c.seed, KIN, c.year * 4 + c.season));
  for (const s of worksSites(c)) st.plan.push(...tripsFor(c, s.site, s.share, d));
  st.plan.sort((a, b) => a.go - b.go);
  let last = -Infinity;
  st.plan = st.plan.map((t) => { const go = Math.max(t.go, last + GATE_GAP); last = go; return { ...t, go }; });
}

/** Seconds late past which a trip starts on the sand rather than at the gate. */
const LATE = 0.5;
const ROAD_PACE = 90;
const roadSeconds = (c: City, t: WorksTrip): number => (wayTo(c, t.site)?.roadPx ?? 0) / ROAD_PACE;

/** Works vehicles whose hour has come drive in at the gate (one that finds no room tries again next step). */
export function departWorks(c: City): void {
  const st = c.sand;
  if (!st || dayKindAt(c.clock) !== 'work') return;
  while (st.next < st.plan.length && st.plan[st.next]!.go <= c.clock) {
    const trip = st.plan[st.next]!;
    // The morning was under way before the curtain rose: an early bus is already out on the sand.
    // Only a trip due before the day opened is already out there; one held up later waits at the gate (no pop-ups).
    const late = c.clock - trip.go - roadSeconds(c, trip);
    const under = late > LATE && trip.go + roadSeconds(c, trip) < (st.dawn ?? 0) + LATE;
    if (under ? !placeOnSand(c, trip, late) : !sendIn(c, trip)) return;
    st.next += 1;
  }
}
