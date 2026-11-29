/** Questions about the network: what is here, and where a block's driveway goes. */
import { CELL } from './constants';
import { dist, lineLength, project, resample, sameCell } from './geom';
import { armHeading, groundArms, ringOuter } from './netCore';
import { closedForWorks, halfWidth } from './roadGeom';
import { endClears } from './turningHead';
import type { Cell, CellRect, Face, Id, Junction, Pt, Road, RoadType } from './types';
import type { Network } from './trafficTypes';

export type { CellRect };

/** How far a driveway goes, cells. */
const REACH = 2.5;
const SAMPLE = 8;
/** Keep driveways out of junctions. */
const JUNCTION_CLEAR = 30;
const TYPE_COST: Readonly<Record<RoadType, number>> = { street: 0, avenue: 6, boulevard: 14, highway: Infinity };
const CENTRE_PULL = 0.2;
const TAP_SLOP = 12;

function rectDistance(r: CellRect, p: Pt): number {
  const dx = Math.max(r.gx * CELL - p.x, 0, p.x - (r.gx + r.w) * CELL);
  const dy = Math.max(r.gy * CELL - p.y, 0, p.y - (r.gy + r.h) * CELL);
  return Math.hypot(dx, dy);
}

/** In front of a block: beyond its front edge (south unless it faces another way), within its frontage. */
function inFront(r: CellRect, p: Pt, face: Face = 's'): boolean {
  const x0 = r.gx * CELL, x1 = (r.gx + r.w) * CELL, y0 = r.gy * CELL, y1 = (r.gy + r.h) * CELL;
  if (face === 's') return p.y > y1 && p.x >= x0 && p.x <= x1;
  if (face === 'n') return p.y < y0 && p.x >= x0 && p.x <= x1;
  if (face === 'e') return p.x > x1 && p.y >= y0 && p.y <= y1;
  return p.x < x0 && p.y >= y0 && p.y <= y1;
}

/**
 * A block's driveway: the best road point within `reach`; with `front`, only on the road along its front edge (south,
 * or `face`); with `open`, not on a road under works. A block facing its own street (`face`) never takes the
 * ministry's road (Saffron Bay's link road from the capital is an avenue, but nobody's gate opens onto it); nor
 * does any block of a city that grows on the player's streets (`ministry` false).
 */
export function nearestAccess(net: Network, rect: CellRect, reach = REACH, front = false, open = false, face?: Face, ministry?: boolean): { road: Id; s: number } | null {
  // Fixed (ministry) roads give a driveway unless refused, or for a block facing a street unless allowed (its own slip road).
  const fixedOk = ministry ?? !face;
  const centre = { x: (rect.gx + rect.w / 2) * CELL, y: (rect.gy + rect.h / 2) * CELL };
  let best: { road: Id; s: number } | null = null;
  let bestScore = Infinity;
  for (const r of net.roads) {
    if (r.flyover || r.bridge || r.type === 'highway' || r.level !== 0 || (open && closedForWorks(r)) || (!fixedOk && r.fixed)) continue;
    const len = lineLength(r.line);
    // A turning head keeps its own clear stretch: no driveway (nor the kerb stop at it) stands in a dead end's circle.
    const [clearA, clearB] = endClears(net, r, Math.min(len * 0.45, JUNCTION_CLEAR));
    const pts = resample(r.line, SAMPLE);
    pts.forEach((p, i) => {
      const s = (len * i) / (pts.length - 1);
      const d = rectDistance(rect, p);
      if (d > reach * CELL || s < clearA || s > len - clearB || (front && !inFront(rect, p, face))) return;
      const score = d + TYPE_COST[r.type] + dist(p, centre) * CENTRE_PULL;
      if (score < bestScore) { bestScore = score; best = { road: r.id, s }; }
    });
  }
  return best;
}

/** The player's junction at a vertex (never a ramp). */
export function junctionAt(net: Network, cell: Cell): Junction | undefined {
  return net.junctions.find((j) => !j.ramp && sameCell(j.cell, cell));
}

/** The road at a place; fractions of a cell are fine. Ground roads first, then decks. */
export function roadAt(net: Network, cell: Cell): Road | undefined {
  const p = { x: cell.gx * CELL, y: cell.gy * CELL };
  let best: Road | undefined;
  let bestD = Infinity;
  for (const r of net.roads) {
    const d = project(r.line, p).d;
    if (d > halfWidth(r) + TAP_SLOP) continue;
    const score = d + (r.flyover ? CELL : 0);
    if (score < bestD) { bestD = score; best = r; }
  }
  return best;
}

/** Is there space for a ring here? A player-readable reason if not. */
export function roundaboutFits(net: Network, node: Id): { readonly ok: boolean; readonly why?: string } {
  const j = net.junctions.find((n) => n.id === node);
  if (!j || j.ramp) return { ok: false, why: 'No junction here' };
  const arms = groundArms(j.arms.map((id) => net.roads.find((r) => r.id === id)!));
  if (arms.length < 3) return { ok: false, why: 'A roundabout needs three roads' };
  const outer = ringOuter(arms);
  if (arms.some((r) => lineLength(r.line) < outer + CELL * 0.75)) return { ok: false, why: 'Too little space: the next junction is too near' };
  return { ok: true };
}

/** Direction an arm leaves the junction, radians. */
export function armDirection(net: Network, node: Id, road: Id): number {
  const r = net.roads.find((q) => q.id === road);
  return r ? armHeading(r, node) : 0;
}
