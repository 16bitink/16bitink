/**
 * A stretch: the pieces of one road from junction to junction (docs/inkroad-build.md "Selecting and rebuilding part
 * of a road"). The network keeps a piece between every two nodes; a tap, the road panel and its buttons act on the
 * whole run of pieces between real stops: a node of 3 or more roads, a gate, a dead end, a flyover ramp, or a join
 * where the road changes (its width, one-way, bus lane, kerb bays, lorry ban). Bends and plain joins are not stops.
 */
import type { Id, Junction, Pt, Road } from './types';

/** Roads and junctions: a Network or a CityView. */
export interface RoadsAndNodes { readonly roads: readonly Road[]; readonly junctions: readonly Junction[] }

/** The pieces in order along the stretch; `dirs[i]` is 1 when piece i runs a to b along that order, -1 when b to a. */
export interface Stretch { readonly ids: readonly Id[]; readonly dirs: readonly (1 | -1)[] }

/** A one-way piece's traffic runs into this node. */
const flowsIn = (r: Road, node: Id): boolean => (r.dir === -1 ? r.a === node : r.b === node);

/** Two pieces meeting at a plain join are the same road to the player: same kind, same switches, one way on. */
export function sameRoad(p: Road, q: Road, node: Id): boolean {
  if (p.flyover || q.flyover || p.level !== q.level) return false;
  const same = p.type === q.type && p.fixed === q.fixed && p.oneWay === q.oneWay && p.busLane === q.busLane && p.kerb === q.kerb
    && p.truckBan === q.truckBan && !!p.freeway === !!q.freeway && !!p.tunnel === !!q.tunnel;
  return same && (!p.oneWay || flowsIn(p, node) !== flowsIn(q, node));
}

/** The piece that carries `r` on past `node`, or null when the node is a stop. */
function onPast(byId: ReadonlyMap<Id, Road>, nodes: ReadonlyMap<Id, Junction>, r: Road, node: Id): Road | null {
  const j = nodes.get(node);
  if (!j || j.gate !== undefined || j.ramp || j.arms.length !== 2) return null;
  const q = byId.get(j.arms[0] === r.id ? j.arms[1]! : j.arms[0]!);
  return q && q.id !== r.id && sameRoad(r, q, node) ? q : null;
}

/** Walk from `start` out through its end `node`: the pieces met, each with the node it was entered by. */
function walk(byId: ReadonlyMap<Id, Road>, nodes: ReadonlyMap<Id, Junction>, start: Road, node: Id, seen: Set<Id>): { road: Road; from: Id }[] {
  const out: { road: Road; from: Id }[] = [];
  let r = start, at = node;
  for (let q = onPast(byId, nodes, r, at); q && !seen.has(q.id); q = onPast(byId, nodes, r, at)) {
    seen.add(q.id);
    out.push({ road: q, from: at });
    at = q.a === at ? q.b : q.a;
    r = q;
  }
  return out;
}

/** The stretch through one piece (just that piece for a flyover or an unknown id). */
export function stretchOf(net: RoadsAndNodes, id: Id): Stretch {
  const byId = new Map(net.roads.map((r) => [r.id, r]));
  const start = byId.get(id);
  if (!start) return { ids: [], dirs: [] };
  if (start.flyover) return { ids: [id], dirs: [1] };
  const nodes = new Map(net.junctions.map((j) => [j.id, j]));
  const seen = new Set<Id>([id]);
  const ahead = walk(byId, nodes, start, start.b, seen);
  const behind = walk(byId, nodes, start, start.a, seen).reverse();
  return {
    ids: [...behind.map((s) => s.road.id), id, ...ahead.map((s) => s.road.id)],
    // Behind the start, a piece entered by its b runs a to b towards the start; ahead, one entered by its a does.
    dirs: [...behind.map((s) => (s.road.b === s.from ? 1 : -1) as 1 | -1), 1 as const, ...ahead.map((s) => (s.road.a === s.from ? 1 : -1) as 1 | -1)],
  };
}

/** The pieces of the stretch, as roads. */
export function stretchRoads(net: RoadsAndNodes, s: Stretch): Road[] {
  const byId = new Map(net.roads.map((r) => [r.id, r]));
  return s.ids.flatMap((id) => { const r = byId.get(id); return r ? [r] : []; });
}

/** The stretch's centre line end to end, for its outline and ghost. */
export function stretchLine(net: RoadsAndNodes, s: Stretch): Pt[] {
  const out: Pt[] = [];
  stretchRoads(net, s).forEach((r, i) => {
    const line = s.dirs[i] === -1 ? [...r.line].reverse() : r.line;
    out.push(...(out.length > 0 ? line.slice(1) : line));
  });
  return out;
}

/** The pieces a road command acts on: the whole stretch when asked, else the one piece. */
export const piecesFor = (net: RoadsAndNodes, road: Id, stretch: boolean | undefined): readonly Id[] => (stretch ? stretchOf(net, road).ids : [road]);
