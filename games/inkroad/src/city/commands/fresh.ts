/** The price of a new road over new ground: shared by a plain drawing and the new part of a drawing over a road. */
import { ROADS } from '../../sim/constants';
import { planRoad } from '../../sim/network';
import type { RoadPlan } from '../../sim/trafficTypes';
import type { Cell, Quote, RoadType } from '../../sim/types';
import { headDiscMeetsBox, newHeads, roadMeetsBox } from '../validateRoadRoom';
import { blockedBy } from '../net';
import type { City } from '../state';
import { BRIDGE_MATCH, BRIDGE_PER_CELL } from '../tune';
import { blockedFootprint, landFor, no } from './shared';
import { RANK } from './widen';

export interface FreshPrice { readonly building: number; readonly land: number; readonly note?: string; readonly plan: RoadPlan }

/** A lot (or car park) the new street's turning head would reach onto: refused as one its paving would (null: none). */
function headBlocked(c: City, plan: RoadPlan): Quote | null {
  const heads = newHeads(c.net, plan.line, [plan.cells[0]!, plan.cells[plan.cells.length - 1]!], plan.type);
  return heads.length > 0 ? blockedFootprint(c, (b) => heads.some((d) => headDiscMeetsBox(b, d))) : null;
}

/** The plan of a new road and its building and land at base prices, or the refusal (with the line it would take). */
export function freshPrice(c: City, cells: readonly Cell[], type: RoadType, oneWay: boolean): Quote | FreshPrice {
  const plan = planRoad(c.net, cells, type, { oneWay, blocked: blockedBy(c) });
  if (!plan.ok) return { ...no(plan.why ?? 'No road fits here'), line: plan.line, ...(plan.at ? { at: plan.at } : {}) };
  const blocked = plan.level === 0 && blockedFootprint(c, (b) => roadMeetsBox(b, plan.line, { type, oneWay }));
  if (blocked) return { ...blocked, line: plan.line };
  const head = plan.level === 0 && headBlocked(c, plan);
  if (head) return { ...head, line: plan.line };
  const bridge = plan.cellsOnWater * BRIDGE_PER_CELL * (1 + RANK[type] * 0.5);
  // Some cities' councils pay part of a bridge.
  const paid = Math.round(bridge * (BRIDGE_MATCH[c.def.id] ?? 0));
  const note = paid > 0 ? `The Council pays ${paid} of the bridge` : undefined;
  return { building: plan.length * ROADS[type].cost + bridge - paid, land: landFor(c, plan.cells.slice(1)), plan, ...(note ? { note } : {}) };
}
