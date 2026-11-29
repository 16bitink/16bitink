/**
 * A road drawn over part of another (the road tool's `over`): the overlapped stretch is rebuilt as the new type, the
 * rest of the drawing is a new road, quoted together. The old road is cut where the overlap starts and ends; those
 * cuts become joins where the road changes width (docs/inkroad-build.md "Selecting and rebuilding part of a road").
 */
import { addRoad, planRoad, setRoad } from '../../sim/network';
import { coveredBy, cutAt, healCuts, healJoins, originOf, runsOf, snapEnds, tooShortToMerge, type Run } from '../../sim/netRebuild';
import { lanesPerLink } from '../../sim/roadGeom';
import { ROADS } from '../../sim/constants';
import { expandCells } from '../../sim/netPlan';
import { cellPt, smoothLine } from '../../sim/geom';
import type { Network } from '../../sim/trafficTypes';
import type { Cell, Command, Pt, Quote, RoadType } from '../../sim/types';
import { blockedBy } from '../net';
import { commitNetwork } from '../network';
import type { City } from '../state';
import { dig, newPieces } from '../crews';
import { WORKS } from '../tune';
import { jobMonths, middle, needTool, no, priced, roadDig } from './shared';
import { jobWorks, noiseWarn, rebuildSum, type Rebuilt } from './widen';
import { freshPrice } from './fresh';

type RoadCmd = Extract<Command, { t: 'road' }>;
const ARTICLE: Readonly<Record<RoadType, string>> = { street: 'a street', avenue: 'an avenue', boulevard: 'a boulevard', highway: 'a highway' };

/** What a drawing over built roads would do: the cut network, the pieces to rebuild, the new runs. */
export interface OverPlan {
  readonly cut: Network;
  readonly rebuilt: readonly Rebuilt[];
  readonly fresh: readonly (readonly Cell[])[];
  readonly cuts: readonly Cell[];
  /** Cells inside the runs along built roads: joins there heal once both sides are rebuilt alike. */
  readonly inside: readonly Cell[];
  readonly line: readonly Pt[];
  /** Is a widened run too short for its lanes to merge back at a join? */
  readonly short: boolean;
}

/** The two end cells of each run along a built road: where the old road is cut. */
const cutCells = (runs: readonly Run[]): Cell[] => runs.filter((r) => r.along).flatMap((r) => [r.cells[0]!, r.cells[r.cells.length - 1]!]);

/** The plan of a drawing that runs along a built road somewhere, else null (an ordinary new road). */
export function overPlan(c: City, cmd: RoadCmd): OverPlan | null {
  const drawn = expandCells(cmd.cells);
  if (!runsOf(c.net.roads, drawn).some((r) => r.along)) return null;
  const cells = snapEnds(c.net.roads, drawn);
  const runs = runsOf(c.net.roads, cells);
  const cuts = cutCells(runs);
  const cut = cutAt(c.net, cuts);
  const rebuilt = coveredBy(cut, runs).flatMap((piece) => { const origin = originOf(c.net, piece); return origin ? [{ piece, origin }] : []; });
  const fresh = runs.filter((r) => !r.along && r.cells.length > 1).map((r) => r.cells);
  const inside = runs.filter((r) => r.along).flatMap((r) => r.cells.slice(1, -1));
  const short = tooShortToMerge(c.net.roads, runs, lanesPerLink, ROADS[cmd.type].lanes * (cmd.oneWay ? 2 : 1));
  return { cut, rebuilt, fresh, cuts, inside, line: smoothLine(cells.map(cellPt)), short };
}

/** The quote for the whole drawing: rebuilt part plus new part, one price, one set of works. */
export function overQuote(c: City, cmd: RoadCmd, plan: OverPlan): Quote {
  const closed = needTool(c, cmd.type);
  if (closed) return { ...no(closed), line: plan.line };
  const changes = plan.rebuilt.some((x) => x.piece.type !== cmd.type);
  if (!changes && plan.fresh.length === 0) return { ...no('It is one already'), line: plan.line };
  if (plan.short) return { ...no(`Too short: ${ARTICLE[cmd.type]} needs room to merge back`), line: plan.line };
  const sum = rebuildSum(c, plan.cut, plan.rebuilt, cmd.type);
  if ('ok' in sum) return { ...sum, line: plan.line };
  let building = sum.building, land = sum.land, note: string | undefined;
  for (const run of plan.fresh) {
    const part = freshPrice(c, run, cmd.type, cmd.oneWay ?? false);
    if ('ok' in part) return { ...part, line: plan.line };
    building += part.building;
    land += part.land;
    note ??= part.note;
  }
  const warn = noiseWarn(c, cmd.type, plan.line) ?? note;
  return priced(c, building, { land, ...jobWorks(c), line: plan.line, ...(warn ? { warn } : {}) });
}

/** Build it: rebuild the covered pieces, then the new runs, all under works; cuts nobody needed heal. */
export function overRun(c: City, cmd: RoadCmd, plan: OverPlan): Pt {
  const months = jobMonths(c, WORKS.job);
  let net = plan.rebuilt.reduce((n, x) => (x.piece.type === cmd.type ? n : setRoad(n, x.piece.id, { type: cmd.type, ...roadDig(c, months), condition: 1 })), plan.cut);
  net = healJoins(net, plan.inside);
  for (const run of plan.fresh) net = addFresh(c, net, run, cmd.type, cmd.oneWay ?? false, months);
  commitNetwork(c, healCuts(net, plan.cuts));
  return middle(plan.line);
}

/** One new run added and dug, or the network as it was if the traffic layer refuses it. */
function addFresh(c: City, net: Network, run: readonly Cell[], type: RoadType, oneWay: boolean, months: number): Network {
  const plan = planRoad(net, run, type, { oneWay, blocked: blockedBy(c) });
  if (!plan.ok) return net;
  try {
    const next = addRoad(net, plan);
    return dig(c, next, newPieces(net, next).map((r) => r.id), months);
  } catch (e) {
    console.warn('InkRoad: network change refused', e);
    return net;
  }
}
