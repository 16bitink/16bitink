/**
 * A small Saffron Bay for driveway tests: the port road, a street along row 26, one south across it and one diagonal,
 * with blocks facing every side of them (test/driveways.test.ts).
 */
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { findSite } from '../src/city/desert/sites';
import { refreshAccess } from '../src/city/places';
import { CELL } from '../src/sim/constants';
import type { CityView, Face, Lot, LotKind } from '../src/sim/types';
import { inner } from './city-helpers';

/** The streets: the port road along row 11, a street down column 18 and east along row 26, one south across it, one diagonal. */
const STREETS = [
  [[16, 11], [40, 11]], [[18, 11], [18, 26], [44, 26]], [[30, 18], [30, 36]], [[30, 36], [40, 46]],
] as const;

interface Placed { readonly kind: LotKind; readonly gx: number; readonly gy: number; readonly w: number; readonly h: number; readonly face: Face }
/** Blocks facing each side of the straight streets: north and south of row 26, east and west of column 30. */
const BLOCKS: readonly Placed[] = [
  { kind: 'home', gx: 20, gy: 22, w: 4, h: 2, face: 's' }, { kind: 'home', gx: 20, gy: 28, w: 4, h: 2, face: 'n' },
  { kind: 'home', gx: 26, gy: 29, w: 2, h: 4, face: 'e' }, { kind: 'home', gx: 32, gy: 29, w: 2, h: 4, face: 'w' },
  { kind: 'shops', gx: 36, gy: 22, w: 2, h: 2, face: 's' }, { kind: 'shops', gx: 36, gy: 28, w: 2, h: 2, face: 'n' },
  { kind: 'office', gx: 26, gy: 19, w: 2, h: 4, face: 'e' }, { kind: 'office', gx: 32, gy: 19, w: 2, h: 4, face: 'w' },
];

function lotOf(c: ReturnType<typeof inner>, p: Placed, id: number): Lot {
  return { id, name: `${p.kind} ${p.face} ${id}`, kind: p.kind, gx: p.gx, gy: p.gy, w: p.w, h: p.h, level: 2, opensYear: 1, maxLevel: 4, access: null, district: 'Test', variant: id, face: p.face, why: 'Test', builder: 'developer' };
}

/** A city with the streets built and the blocks standing, at the start of a workday's year. */
export function drivewayTown(seed = 1): { readonly city: CityView; readonly ids: readonly number[]; readonly diagonal: number } {
  const city = createCity(SAFFRON, seed);
  city.apply({ t: 'next' });
  const c = inner(city);
  c.money = 1e9;
  for (const cells of STREETS) {
    const q = city.apply({ t: 'road', cells: cells.map(([gx, gy]) => ({ gx, gy })), type: 'street', over: true });
    if (!q.ok) throw new Error(`street refused: ${q.why}`);
  }
  // Works finish: every road open from the next day.
  c.net = { ...c.net, roads: c.net.roads.map((r) => ({ ...r, works: 0 })) };
  const base = c.lots.length;
  c.lots = [...c.lots, ...BLOCKS.map((p, i) => lotOf(c, p, base + i))];
  const site = findSite(c, { w: 4, h: 2, near: { x: 36 * CELL, y: 41 * CELL }, street: true, reach: 6, turns: true, salt: 1 });
  if (!site?.face) throw new Error('no site by the diagonal');
  const diagonal = c.lots.length;
  c.lots = [...c.lots, lotOf(c, { kind: 'home', gx: site.gx, gy: site.gy, w: site.w, h: site.h, face: site.face }, diagonal)];
  refreshAccess(c);
  return { city, ids: [...BLOCKS.map((_, i) => base + i), diagonal], diagonal };
}

