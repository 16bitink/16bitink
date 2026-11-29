import { CELL, TRIPS_PER_CAR } from '../../sim/constants';
import { project } from '../../sim/geom';
import type { Id, NeedMeasure } from '../../sim/types';
import { builtArea } from '../geometry';
import { population } from '../growth';
import type { City } from '../state';
import { sandOf, wayTo, worksGate } from './sandWay';

/**
 * What the chain of needs counts, in real people and vehicles a day (the design: numbers are real residents, the
 * drawn households stand for them at the city's scale). Read from the last workday and the city's blocks.
 */
export interface Census {
  readonly workers: number;
  readonly camp: number;
  readonly residents: number;
  readonly children: number;
  readonly firms: number;
  readonly vehicles: number;
  /** Is the port (the works site) on a street from the highway? */
  readonly linked: boolean;
  /** A beach with a street beside it. */
  readonly beach: number;
}

const CHILD_SHARE = 0.22;
/** Office cells a firm takes. */
const CELLS_PER_FIRM = 2;
/** A vehicle on the works is two passes of the port road a day. */
const PASSES = 2;
/** A beach counts as reached when a street comes within this many cells of it. */
const BEACH_REACH = 2.5;

export const NO_CENSUS: Census = { workers: 0, camp: 0, residents: 0, children: 0, firms: 0, vehicles: 0, linked: false, beach: 0 };

/** Is the works site (the port) reached by street now? */
export function portLinked(c: City): boolean {
  const g = c.def.growth;
  const port = g ? c.lots.find((l) => l.name === g.works.lot) : undefined;
  // The port's own access road stands from the start: it is linked once the player's streets join it to the highway.
  return !!port && port.access !== null && onGateRoads(c, port.access.road);
}

/** Is a road joined to the highway's gate by roads (built or still under works): the port's street reaches it. */
function onGateRoads(c: City, road: Id): boolean {
  const gate = worksGate(c);
  const r = c.net.roads.find((x) => x.id === road);
  if (gate === null || !r) return false;
  const seen = new Set<Id>([gate]);
  for (let grew = true; grew;) {
    grew = false;
    for (const x of c.net.roads) if (seen.has(x.a) !== seen.has(x.b)) { seen.add(x.a); seen.add(x.b); grew = true; }
  }
  return seen.has(r.a) || seen.has(r.b);
}

/** Drawn vehicles that drove onto the port's street last day (works, commuters, visitors). */
function portRoadCars(c: City): number {
  const g = c.def.growth;
  const port = g ? c.lots.find((l) => l.name === g.works.lot) : undefined;
  return port?.access ? c.measures.roads.get(port.access.road)?.cars ?? 0 : 0;
}

/** The camp's beds: the works' timetable, while the camp stands. */
function campBeds(c: City): number {
  const g = c.def.growth;
  if (!g || !c.lots.some((l) => l.need === 'camp' && l.level > 0)) return 0;
  return g.works.camp[c.year === 1 ? c.season : g.works.camp.length - 1] ?? 0;
}

function beachesReached(c: City): number {
  return (c.def.beaches ?? []).filter((b) => {
    const mid = { x: (b.gx + b.w / 2) * CELL, y: (b.gy + b.h / 2) * CELL };
    return c.net.roads.some((r) => !r.flyover && r.type !== 'highway' && project(r.line, mid).d < BEACH_REACH * CELL + (Math.max(b.w, b.h) * CELL) / 2);
  }).length;
}

/**
 * Real vehicles a day on the port's road: the works' at the trip scale (a drawn lorry its real loads, a bus one bus),
 * each passing twice, and every other drawn car there as the real trips it stands for.
 */
function realVehicles(c: City): number {
  const st = sandOf(c);
  const lorries = st.lorries ?? 0;
  const works = (lorries * (c.def.growth?.works.lorryLoads ?? 1) + st.vehicles - lorries) * PASSES;
  const others = Math.max(0, portRoadCars(c) - st.vehicles * PASSES);
  return works + others * TRIPS_PER_CAR;
}

/** Today's census, from yesterday's works counts and the blocks standing now. */
export function takeCensus(c: City): Census {
  const g = c.def.growth;
  if (!g) return NO_CENSUS;
  const st = sandOf(c);
  const camp = campBeds(c);
  const residents = Math.round(population(c) * g.scale + camp);
  const offices = c.lots.filter((l) => l.kind === 'office' && l.level > 0).reduce((n, l) => n + builtArea(l), 0);
  return {
    workers: Math.max(st.workers, c.census?.workers ?? 0), camp, residents, children: Math.round(residents * CHILD_SHARE),
    firms: Math.floor(offices / CELLS_PER_FIRM), vehicles: realVehicles(c),
    linked: portLinked(c), beach: beachesReached(c),
  };
}

/** The count a step reads. */
export function countOf(n: Census, m: NeedMeasure): number {
  switch (m) {
    case 'workers': return n.workers;
    case 'camp': return n.camp;
    case 'residents': return n.residents;
    case 'children': return n.children;
    case 'firms': return n.firms;
    case 'vehicles': return n.vehicles;
    case 'beach': return n.beach;
    case 'visitors': return 0;
    default: return 0;
  }
}

/** Back from a save (all numbers, or none). */
export function readCensus(x: unknown): Census | undefined {
  if (typeof x !== 'object' || x === null) return undefined;
  const o = x as Record<string, unknown>;
  const keys = ['workers', 'camp', 'residents', 'children', 'firms', 'vehicles', 'beach'] as const;
  if (!keys.every((k) => typeof o[k] === 'number' && Number.isFinite(o[k]))) return undefined;
  const n = (k: (typeof keys)[number]): number => o[k] as number;
  return { workers: n('workers'), camp: n('camp'), residents: n('residents'), children: n('children'), firms: n('firms'), vehicles: n('vehicles'), linked: o.linked === true, beach: n('beach') };
}
