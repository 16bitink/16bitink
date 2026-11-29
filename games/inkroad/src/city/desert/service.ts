import { CELL } from '../../sim/constants';
import { project } from '../../sim/geom';
import { addRoad, planRoad } from '../../sim/network';
import type { GrowthDef, NeedStep, Pt } from '../../sim/types';
import { blockedBy } from '../net';
import { commitNetwork } from '../network';
import type { City } from '../state';
import type { Site } from './sites';

/**
 * The roadside service area (the coordinator, November 29): the highway row's band leaves the petrol station no
 * frontage, so as on real highways it stands just outside the band on a fixed site, its forecourt on a short slip road
 * of its own that crosses the band from the highway row. Only the petrol station gets this (NeedStep.service).
 */
type Service = NonNullable<GrowthDef['works']['service']>;

/** Plan px of a grid vertex. */
const px = (cell: readonly number[]): Pt => ({ x: cell[0]! * CELL, y: cell[1]! * CELL });

/** Does a road already pass through this point (the slip's top on the highway row, or the slip itself)? */
const roadAt = (c: City, p: Pt): boolean => c.net.roads.some((r) => project(r.line, p).d < 1);

/** The slip road's ends: its top on the highway row, its turning head past the forecourt. */
const endsOf = (sv: Service): { readonly top: Pt; readonly head: Pt } =>
  ({ top: px(sv.slip.cells[0]!), head: px(sv.slip.cells[sv.slip.cells.length - 1]!) });

/** The service area's site, once the highway row is a road where its slip road leaves it (else none yet). */
export function serviceSite(c: City, g: GrowthDef, s: NeedStep): Site | null {
  const sv = g.works.service;
  if (!sv || !roadAt(c, endsOf(sv).top)) return null;
  return { gx: sv.lot[0], gy: sv.lot[1], w: s.w, h: s.h, face: sv.face };
}

/** Lay the slip road with the station (a fixed road: the fuel company's, not the player's); false when it cannot. */
export function buildSlip(c: City, g: GrowthDef): boolean {
  const sv = g.works.service;
  if (!sv) return false;
  if (roadAt(c, endsOf(sv).head)) return true;
  const plan = planRoad(c.net, sv.slip.cells.map(([gx, gy]) => ({ gx, gy })), sv.slip.type, { blocked: blockedBy(c) });
  if (!plan.ok) return false;
  commitNetwork(c, addRoad(c.net, plan, { fixed: true }));
  return true;
}

/**
 * The service area's vertices kept clear until the station stands: its lot's inside, its forecourt and the slip road's
 * line across the band (a block may share the lot's west edge, as beside any lot).
 */
export function serviceKeep(c: City, g: GrowthDef): string[] {
  const sv = g.works.service;
  const s = g.needs.find((x) => x.service);
  if (!sv || !s || c.lots.some((l) => l.need === s.id)) return [];
  const [x0, y0] = sv.lot;
  const top = sv.slip.cells[0]!, head = sv.slip.cells[sv.slip.cells.length - 1]!;
  const out: string[] = [];
  for (let gx = x0 + 1; gx <= top[0]!; gx++) for (let gy = y0 + 1; gy < y0 + s.h; gy++) out.push(`${gx},${gy}`);
  for (let gy = top[1]! + 1; gy <= head[1]!; gy++) out.push(`${top[0]},${gy}`);
  return out;
}
