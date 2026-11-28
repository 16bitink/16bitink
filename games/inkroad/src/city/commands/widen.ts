/**
 * Rebuilding pieces of road as another type: the refusals and the price, piece by piece. The road panel's Widen
 * (a whole stretch) and a road drawn over part of another (src/city/commands/rebuild.ts) both price this way.
 */
import { ringOuter } from '../../sim/netCore';
import { sidewalkWidth } from '../../sim/roadGeom';
import { BRIDGE_PER_CELL, WIDEN } from '../tune';
import { ROADS, CELL } from '../../sim/constants';
import type { Network } from '../../sim/trafficTypes';
import type { CellRect, Lot, Pt, Quote, Road, RoadType } from '../../sim/types';
import { junctionMeetsBox, roadMeetsBox } from '../validateRoadRoom';
import { polyLength } from '../geometry';
import type { City } from '../state';
import { blockedFootprint, homesBeside, isGround, jobMonths, landFor, needTool, nightRate, no, noAt, priced, roadWorks } from './shared';
import { WORKS } from '../tune';

/** A piece to rebuild (in `net`, maybe cut from a longer road) and the road it was cut from (in the city's net). */
export interface Rebuilt { readonly piece: Road; readonly origin: Road }

export const RANK: Readonly<Record<RoadType, number>> = { street: 0, avenue: 1, boulevard: 2, highway: 3 };
export const BUSY = 'Men with shovels are here already';
const NOISY_CELLS = 1.6;

export const cellsOf = (r: Pick<Road, 'line'>): number => polyLength(r.line) / CELL;
const wetCells = (c: City, r: Road): number => r.cells.filter((x) => c.net.terrain[x.gy]?.[x.gx] === '~').length;
const rectOf = (l: Lot): CellRect => ({ gx: l.gx, gy: l.gy, w: l.w, h: l.h });

/** Why the road may not be rebuilt as `type` at all (the piece's own kind, owner and works). */
function kindRefusal(c: City, x: Rebuilt, type: RoadType): Quote | null {
  if (!isGround(x.origin)) return no('Pick a road on the ground');
  const closed = needTool(c, type);
  if (closed) return no(closed);
  if (x.origin.fixed) return no('The highway ministry owns this one');
  if (x.origin.works > 0) return no(BUSY);
  return null;
}

/** A wider road needs room: old walls, blocks beside it, a roundabout it joins grows too. */
function roomRefusal(c: City, net: Network, x: Rebuilt, type: RoadType): Quote | null {
  const r = x.piece;
  if (!c.def.rules.widen || r.cells.some((q) => c.net.terrain[q.gy]?.[q.gx] === 'h')) return no('These old walls will not move');
  const next = { ...r, type };
  const blocked = blockedFootprint(c, (b) => roadMeetsBox(b, next.line, next));
  if (blocked) return blocked;
  for (const j of net.junctions) {
    if (j.control !== 'roundabout' || j.arms.length < 3 || !j.arms.includes(r.id)) continue;
    const arms = j.arms.map((id) => (id === r.id ? next : net.roads.find((q) => q.id === id)!)).filter((arm) => !arm.flyover);
    const reach = ringOuter(arms) + Math.max(...arms.map(sidewalkWidth));
    const near = blockedFootprint(c, (b) => junctionMeetsBox(b, j.x, j.y, reach));
    if (near) return near;
  }
  return null;
}

/** Why this piece may not become `type`, or null. Same type is no refusal here: callers skip or refuse it. */
export function rebuildRefusal(c: City, net: Network, x: Rebuilt, type: RoadType): Quote | null {
  const kind = kindRefusal(c, x, type);
  if (kind) return kind;
  const room = RANK[type] > RANK[x.piece.type] ? roomRefusal(c, net, x, type) : null;
  if (room) return room;
  const door = type === 'highway' ? c.lots.find((l) => l.access?.road === x.origin.id) : undefined;
  return door ? noAt({ why: `The driveway of ${door.name} opens here: not onto a highway`, at: rectOf(door) }) : null;
}

/** Building and land for one piece: the new road less what is kept of the old, wider land, a wider bridge. `paid`: cells whose land is bought already (a joint shared with the piece before). */
export function rebuildPrice(c: City, r: Road, type: RoadType, paid: ReadonlySet<string> = new Set()): { readonly building: number; readonly land: number } {
  const step = RANK[type] - RANK[r.type];
  const per = Math.max(2, ROADS[type].cost - ROADS[r.type].cost * WIDEN.keep);
  const land = step > 0 ? landFor(c, r.cells.filter((q) => !paid.has(`${q.gx},${q.gy}`))) * WIDEN.land * step : 0;
  const water = r.bridge ? Math.max(0, wetCells(c, r) * BRIDGE_PER_CELL * 0.5 * step) : 0;
  return { building: (cellsOf(r) * per + water) * nightRate(c), land };
}

/** A wide road past homes is noisy. */
export function noiseWarn(c: City, type: RoadType, line: readonly Pt[]): string | undefined {
  if (type === 'street') return undefined;
  const n = homesBeside(c, line, NOISY_CELLS);
  return n > 0 ? `Runs past ${n} block${n > 1 ? 's' : ''} of homes: noise` : undefined;
}

/** A road job's length: a few days of works, closing the road (not by night). */
export const jobWorks = (c: City): ReturnType<typeof roadWorks> => roadWorks(c, jobMonths(c, WORKS.job));

/** The first refusal among the pieces, else the summed building and land (pieces already of `type` cost nothing). */
export function rebuildSum(c: City, net: Network, xs: readonly Rebuilt[], type: RoadType): Quote | { readonly building: number; readonly land: number } {
  let building = 0, land = 0;
  const paid = new Set<string>();
  for (const x of xs) {
    if (x.piece.type === type) continue;
    const why = rebuildRefusal(c, net, x, type);
    if (why) return why;
    const p = rebuildPrice(c, x.piece, type, paid);
    for (const q of x.piece.cells) paid.add(`${q.gx},${q.gy}`);
    building += p.building;
    land += p.land;
  }
  return { building, land };
}

/** The quote for rebuilding these pieces, along `line`. */
export function rebuildQuote(c: City, net: Network, xs: readonly Rebuilt[], type: RoadType, line: readonly Pt[]): Quote {
  if (xs.every((x) => x.piece.type === type)) return no('It is one already');
  const sum = rebuildSum(c, net, xs, type);
  if ('ok' in sum) return sum;
  const warn = noiseWarn(c, type, line);
  return priced(c, sum.building, { land: sum.land, ...jobWorks(c), line, ...(warn ? { warn } : {}) });
}
