import { CELL } from '../sim/constants';
import type { Id, Lot, Pt } from '../sim/types';
import { isPeak } from './clock';
import type { Place, Spot } from './day';
import { builtArea, centreOf, cellsToBlock, clamp, midOf, polyLength } from './geometry';
import { accessPoint, tripAccess } from './places';
import { accessOpen } from './net';
import type { City } from './state';
import { has, lotById } from './state';
import { beachLot, publicBeaches } from './rules/beach';
import { kerbSlotCount, streetSlotCount } from './slots';
import { rehome } from './stand';
import { lotLayout, parkLayout, sandLayout } from './spotShapes';
import { COST, HOME_SPACES, KERB_PER_CELL, PARK_RADIUS, PRIVATE_PER_CELL, PUMPS, SAND_PER_CELL, SAND_YEARS, SEARCH_MINUTES, SWEET } from './tune';
import { feltPrices } from './economy';

export const occupancy = (s: Spot): number => (s.spaces > 0 ? s.used / s.spaces : 1);
export const meanOccupancy = (s: Spot): number => (s.samples > 0 ? s.sum / s.samples : 0);

function lotSpaces(c: City, l: Lot): number {
  if (l.kind === 'fuel') return PUMPS;
  const per = l.kind === 'home' ? (HOME_SPACES[l.level] ?? 0) * (has(c, 'doorstep') ? 1.4 : 1) : PRIVATE_PER_CELL[l.kind] ?? 0;
  return Math.round(builtArea(l) * per * (l.kind !== 'home' ? SAND_YEARS[c.year - 1] ?? 1 : 1));
}

/** Kerb bays the balance gives a road, never more than are painted on it; a small street holds fewer cars, unevenly. */
export const kerbSpaces = (line: readonly Pt[]): number => kerbSlotCount(polyLength(line), Math.max(1, Math.round((polyLength(line) / CELL) * KERB_PER_CELL)));
export const streetSpaces = (line: readonly Pt[]): number => streetSlotCount(polyLength(line));

/** Places where cars may stand. street, sand and double are where they stand when there is no such place. */
export const isLegal = (s: Spot): boolean => s.kind !== 'street' && s.kind !== 'sand' && s.kind !== 'double';

/** Every parking place there is now. Keeps who is parked where the place still exists; cars of a place that went move to the nearest. */
export function buildSpots(c: City): void {
  const old = c.day.spots;
  const next = new Map<string, Spot>();
  const put = (s: Omit<Spot, 'used' | 'sum' | 'samples' | 'cars' | 'ver'>): void => {
    // Cars parked or on their way hold the spot itself, so a place that stays keeps its object.
    const was = old.get(s.key);
    next.set(s.key, was ? Object.assign(was, s) : { ...s, used: 0, sum: 0, samples: 0, cars: [], ver: 0 });
  };
  legalSpots(c, put);
  roughSpots(c, put);
  for (const [key, s] of old) if (s.kind === 'double' && !next.has(key) && c.net.roads.some((r) => r.id === s.id)) next.set(key, s);
  c.day.spots = next;
  for (const [key, s] of old) if (!next.has(key) && s.cars.length > 0) rehome(c, s);
}

type Put = (s: Omit<Spot, 'used' | 'sum' | 'samples' | 'cars' | 'ver'>) => void;

/**
 * Does a lot take its cars in through its own gate and park them inside, out of sight (as a multi-storey does)? A
 * growing city's port: its front is open sand up to its street's turning head, so a row of bays there would be cars
 * parked on the sand (round 2 of the port street; the coordinator: nothing parks on open sand but the works' vehicles).
 */
const takesCarsInside = (c: City, l: Lot): boolean => !!c.def.growth && l.kind === 'port';

function legalSpots(c: City, put: Put): void {
  for (const l of c.lots) {
    if (l.level === 0 || !l.access) continue;
    const layout = lotLayout(c.net.roads, l);
    // A lot that takes its cars inside keeps the spaces its front row would hold, none drawn (as a multi-storey's).
    const inside = takesCarsInside(c, l);
    put({ key: `lot:${l.id}`, kind: l.kind === 'home' ? 'home' : 'private', id: l.id, spaces: Math.min(lotSpaces(c, l), layout.poses.length), access: tripAccess(c, l) ?? l.access, at: centreOf(l), ...(inside ? {} : { layout }) });
  }
  for (const r of c.net.roads) {
    if (!r.kerb || r.level !== 0) continue;
    put({ key: `kerb:${r.id}`, kind: 'kerb', id: r.id, spaces: kerbSpaces(r.line), access: { road: r.id, s: polyLength(r.line) / 2 }, at: midOf(r) });
  }
  for (const p of c.parks) {
    if (!p.access) continue;
    // Multi-storey and underground car parks take their cars inside: no slots drawn, every space counts.
    const layout = parkLayout(c.net.roads, p);
    const drawn = layout.poses.length > 0;
    put({ key: `park:${p.id}`, kind: 'park', id: p.id, spaces: drawn ? Math.min(p.spaces, layout.poses.length) : p.spaces, access: tripAccess(c, p) ?? p.access, at: centreOf(p), ...(drawn ? { layout } : {}) });
  }
}

/** Small streets without bays, and the sand of a public beach. */
function roughSpots(c: City, put: Put): void {
  for (const r of c.net.roads) {
    if (r.type !== 'street' || r.kerb || r.level !== 0 || r.works > 0) continue;
    put({ key: `street:${r.id}`, kind: 'street', id: r.id, spaces: streetSpaces(r.line), access: { road: r.id, s: polyLength(r.line) / 2 }, at: midOf(r) });
  }
  for (const b of publicBeaches(c)) {
    const lot = beachLot(c, b);
    if (!lot?.access) continue;
    const layout = sandLayout(c.net.roads, b);
    put({ key: `sand:${b.id}`, kind: 'sand', id: lot.id, spaces: Math.min(Math.max(1, Math.round(b.w * b.h * SAND_PER_CELL)), layout.poses.length), access: tripAccess(c, lot) ?? lot.access, at: centreOf(lot), layout });
  }
}

/** Where a driver leaves the car when every place they may use is full: a small street near, the sand by a beach. */
export function roughSpot(c: City, place: Place, tried: readonly string[]): Spot | null {
  const l = 'lot' in place ? lotById(c, place.lot) : undefined;
  if (!l) return null;
  let best: Spot | null = null;
  let bestCells = Infinity;
  for (const s of c.day.spots.values()) {
    if ((s.kind !== 'street' && s.kind !== 'sand') || s.used >= s.spaces || tried.includes(s.key) || !accessOpen(c.net, s.access)) continue;
    if (s.kind === 'sand' && s.id !== l.id && cellsToBlock(l, s.at) > PARK_RADIUS) continue;
    const cells = cellsToBlock(l, s.at);
    if (cells <= PARK_RADIUS && cells < bestCells) { bestCells = cells; best = s; }
  }
  return best;
}

/** Coins (as drivers feel them) a driver pays to leave a car here now. Residents with a permit park free near home. */
export function priceAt(c: City, s: Spot, clock: number, home: boolean): number {
  if (s.kind !== 'kerb' && s.kind !== 'park') return 0;
  if (home && c.policies.permits) return 0;
  return isPeak(clock) ? feltPrices(c).parkPeak : feltPrices(c).park;
}

/** Minutes a driver expects to circle at this place. */
export function searchMinutes(c: City, s: Spot): number {
  const over = clamp(occupancy(s) - SWEET, 0, 1) / (1 - SWEET);
  return over * over * (has(c, 'app') ? SEARCH_MINUTES.app : SEARCH_MINUTES.plain);
}

export const walkCells = (l: Lot, s: Spot): number => ((s.kind === 'private' || s.kind === 'home') && s.id === l.id ? 0 : cellsToBlock(l, s.at));

/** What leaving the car here costs a visitor to this block, in minutes. */
export function spotCost(c: City, l: Lot, s: Spot, clock: number, home: boolean): number {
  return priceAt(c, s, clock, home) * COST.minPerCoin + walkCells(l, s) * COST.walkPerCell + searchMinutes(c, s);
}

export function spotsNear(c: City, l: Lot): readonly Spot[] {
  const out: Spot[] = [];
  for (const s of c.day.spots.values()) {
    // Nobody heads for a place on a road under works: its cars stay, new ones go elsewhere.
    if (!isLegal(s) || !accessOpen(c.net, s.access)) continue;
    if (s.kind === 'private' || s.kind === 'home') { if (s.id === l.id) out.push(s); continue; }
    if (cellsToBlock(l, s.at) <= PARK_RADIUS) out.push(s);
  }
  return out;
}

/**
 * The place a driver heads for. Nobody sees a full car park from far away, so
 * a full place only looks slow to search; `tried` ones are known to be full.
 */
export function chooseSpot(c: City, place: Place, clock: number, home: boolean, tried: readonly string[]): Spot | null {
  const l = 'lot' in place ? lotById(c, place.lot) : undefined;
  if (!l) return null;
  let best: Spot | null = null;
  let bestCost = Infinity;
  for (const s of spotsNear(c, l)) {
    if (tried.includes(s.key)) continue;
    const cost = spotCost(c, l, s, clock, home);
    if (cost < bestCost) { bestCost = cost; best = s; }
  }
  return best;
}

export function sampleSpots(c: City): void {
  for (const s of c.day.spots.values()) { s.sum += occupancy(s); s.samples += 1; }
}

/** Show live occupancy on the car parks (a new array only when something changed). */
export function publishParks(c: City): void {
  let changed = false;
  const next = c.parks.map((p) => {
    const s = c.day.spots.get(`park:${p.id}`);
    if (!s || s.used === p.used) return p;
    changed = true;
    return { ...p, used: s.used };
  });
  if (changed) c.parks = next;
}

export function kerbFullness(c: City, road: Id): number {
  const s = c.day.spots.get(`kerb:${road}`);
  return s ? occupancy(s) : 0;
}

/** How hard it is to park at a block now, 0 easy to 1 full. */
export function lotFullness(c: City, l: Lot): number {
  const near = spotsNear(c, l);
  const total = near.reduce((n, s) => n + s.spaces, 0);
  return total === 0 ? 0 : clamp(near.reduce((n, s) => n + s.used, 0) / total, 0, 1);
}

export const spotPoint = (c: City, s: Spot): Pt => accessPoint(c, s.access);
