import { CELL, ROADS } from '../sim/constants';
import { removeRoad, setJunctionWorks, setRoad } from '../sim/network';
import type { Network } from '../sim/trafficTypes';
import type { Id, Road } from '../sim/types';
import { roadDig } from './commands/shared';
import { polyLength } from './geometry';
import { earn } from './money';
import type { City, Job } from './state';
import { REFUND } from './tune';
import { worksOf } from './economy';

/** Road jobs: the roads the crews dig up, and what they do when their days are up. */

/** Pieces of road a build made: new ids that do not lie inside a road that was already there (a split half does). */
export function newPieces(before: Network, after: Network): readonly Road[] {
  const had = new Set(before.roads.map((r) => r.id));
  const inside = (r: Road): boolean => before.roads.some((o) => r.cells.every((x) => o.cells.some((y) => y.gx === x.gx && y.gy === x.gy)));
  return after.roads.filter((r) => !had.has(r.id) && !inside(r));
}

/** The roads dug up for `months` of works begun now (closed unless done by night). */
export const dig = (c: City, net: Network, ids: readonly Id[], months: number): Network => ids.reduce((n, id) => setRoad(n, id, roadDig(c, months)), net);

/** Roads joined to the first fixed road. */
export function reach(net: Pick<Network, 'roads'>): ReadonlySet<number> {
  const start = net.roads.find((r) => r.fixed) ?? net.roads[0];
  const seen = new Set<number>();
  const stack = start ? [start] : [];
  while (stack.length > 0) {
    const r = stack.pop()!;
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    for (const q of net.roads) if (!seen.has(q.id) && [q.a, q.b].some((n) => n === r.a || n === r.b)) stack.push(q);
  }
  return seen;
}

/** Would closing these roads leave a block or a map gate with no way in? Then they stay open (slowly) instead. */
export function cutsOff(c: City, closed: readonly Id[]): boolean {
  const shut = new Set(closed);
  const open = c.net.roads.filter((r) => !shut.has(r.id));
  if (c.net.roads.some((r) => r.fixed && shut.has(r.id))) return true;
  const was = reach(c.net);
  const now = reach({ roads: open });
  return open.some((r) => r.fixed && !now.has(r.id)) || c.lots.some((l) => l.access && was.has(l.access.road) && (shut.has(l.access.road) || !now.has(l.access.road)));
}

/** A road taken out of the books: the Council gives part of its price back. */
export function takeAway(c: City, net: Network, r: Road): Network {
  earn(c, 'grant', Math.round(worksOf(c, (polyLength(r.line) / CELL) * ROADS[r.type].cost * REFUND)));
  return removeRoad(net, r.id);
}

/** A street becomes a square where it was. */
export function openSquare(c: City, r: Road): void {
  const xs = r.cells.map((x) => x.gx);
  const ys = r.cells.map((x) => x.gy);
  const at = { gx: Math.min(...xs), gy: Math.min(...ys) };
  c.lots = [...c.lots, {
    id: c.lots.length, name: 'The New Square', kind: 'square', ...at, w: Math.max(1, Math.max(...xs) - at.gx), h: Math.max(1, Math.max(...ys) - at.gy),
    level: 1, opensYear: c.year, maxLevel: 1, access: null, district: 'Squares', variant: 0,
  }];
}

/** A job to run when its works end. */
export const later = (c: City, job: Job): void => { c.jobs = [...(c.jobs ?? []), job]; };

/** Jobs whose time is up: roads go, squares open, junction boxes open. Returns the net after them and whether it changed. */
export function finishJobs(c: City, net: Network, now: number): { readonly net: Network; readonly changed: boolean } {
  const due = (c.jobs ?? []).filter((j) => j.ends <= now);
  if (due.length === 0) return { net, changed: false };
  c.jobs = (c.jobs ?? []).filter((j) => j.ends > now);
  const out = due.reduce((n, j) => finish(c, n, j), net);
  return { net: out, changed: true };
}

function finish(c: City, net: Network, j: Job): Network {
  if (j.kind === 'junction') return setJunctionWorks(net, j.node, 0);
  const r = net.roads.find((x) => x.id === j.road);
  if (!r) return net;
  if (j.kind === 'remove') return takeAway(c, net, r);
  openSquare(c, r);
  return removeRoad(net, r.id);
}
