import { CELL } from '../../sim/constants';
import { halfWidth, sidewalkWidth } from '../../sim/roadGeom';
import type { Id, Lot, Pt } from '../../sim/types';
import { clamp, lotRect, pointAlong } from '../geometry';
import { ALONG, MARK_HALF, RUT_HALF, onFootprint, type Footprint } from './trackFoot';

/**
 * The paved driveway apron: a road keeps a cell off a lot, so between its kerb (or its turning head's) and a gated
 * lot's gate lay bare sand worn by tyres (the owner, November 29: "the road doesn't reach the port"). A lot with a gate
 * gets a strip of road across that gap, as wide as its gate. Pure; drawn by src/render/ground/roadPaint.ts, and the
 * tyre ruts keep off it (src/city/desert/tracks.ts).
 */
const STREET = { type: 'street' as const, oneWay: false };

/** Gated lots by look (a lot with none: by kind): px their picture's gate stands south of the lot, and the gate's paved width. The port's lot ends a cell short of the street's row. */
export const GATED: Readonly<Record<string, { readonly reach: number; readonly width: number }>> = {
  portworks: { reach: CELL - halfWidth(STREET) - sidewalkWidth(STREET), width: 24 },
  // The finished terminal's picture ends at its lot, gate strip and all.
  port: { reach: 0, width: 24 },
};

/** Px the apron runs on into the road's paving, so the road's kerb shows no line across its mouth (a dropped kerb). */
export const DROP = 7;
/** Px along the way between probes of the road's footprint. */
const STEP = 1;
/** A gap this short needs no apron. */
const MIN_GAP = 3;

export interface Apron {
  readonly lot: Id;
  /** The gate, on the lot's front edge. */
  readonly gate: Pt;
  /** Where it meets the road, a little inside the paving. */
  readonly join: Pt;
  readonly half: number;
}

/** Where on a lot's front its driveway point faces: the nearest point of the lot with its picture's reach. */
function gateOf(l: Lot, p: Pt, reach: number): Pt {
  const r = lotRect(l);
  return { x: clamp(p.x, r.x, r.x + r.w), y: clamp(p.y, r.y, r.y + r.h + reach) };
}

/** The first point walking from the gate toward the driveway point that lies on the road's footprint, or null when none does. */
function roadEdge(foot: Footprint, gate: Pt, p: Pt): Pt | null {
  const len = Math.hypot(p.x - gate.x, p.y - gate.y);
  if (len === 0) return null;
  for (let d = 0; d <= len; d += STEP) {
    const at = { x: gate.x + ((p.x - gate.x) * d) / len, y: gate.y + ((p.y - gate.y) * d) / len };
    if (onFootprint(foot, at, 0)) return d < MIN_GAP ? null : at;
  }
  return null;
}

/** One lot's apron, or null: no gate, no driveway, or no gap between the gate and the road. */
function apronOf(l: Lot, foot: Footprint, lineOf: (road: Id) => readonly Pt[] | undefined): Apron | null {
  const gated = GATED[l.look ?? l.kind];
  const line = l.access ? lineOf(l.access.road) : undefined;
  if (!gated || !l.access || !line || l.level === 0) return null;
  const p = pointAlong(line, l.access.s);
  const gate = gateOf(l, p, gated.reach);
  const edge = roadEdge(foot, gate, p);
  if (!edge) return null;
  const len = Math.hypot(p.x - gate.x, p.y - gate.y);
  const k = (DROP + Math.hypot(edge.x - gate.x, edge.y - gate.y)) / len;
  return { lot: l.id, gate, join: { x: gate.x + (p.x - gate.x) * Math.min(1, k), y: gate.y + (p.y - gate.y) * Math.min(1, k) }, half: gated.width / 2 };
}

/** Every open gated lot's apron on a network's footprint. */
export function apronsOf(lots: readonly Lot[], foot: Footprint, roads: readonly { readonly id: Id; readonly line: readonly Pt[] }[]): Apron[] {
  const lineOf = (id: Id): readonly Pt[] | undefined => roads.find((r) => r.id === id)?.line;
  return lots.flatMap((l) => apronOf(l, foot, lineOf) ?? []);
}

/** Does a point lie on an apron (its strip, `pad` px wider)? */
export function onApron(a: Apron, p: Pt, pad: number): boolean {
  const dx = a.join.x - a.gate.x, dy = a.join.y - a.gate.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : clamp(((p.x - a.gate.x) * dx + (p.y - a.gate.y) * dy) / len2, 0, 1);
  return Math.hypot(p.x - a.gate.x - t * dx, p.y - a.gate.y - t * dy) <= a.half + pad;
}

/** Would a rut stamp at (x, y) along heading `a` lie on or under an apron (the same stamp test as a road's footprint)? */
export function markOnApron(aprons: readonly Apron[], x: number, y: number, a: number): boolean {
  const c = Math.cos(a), s = Math.sin(a);
  return aprons.some((ap) => ALONG.some((k) => onApron(ap, { x: x + c * k * MARK_HALF, y: y + s * k * MARK_HALF }, RUT_HALF)));
}
