import { CELL } from '../../sim/constants';
import type { Lot, Pt, VehicleKind } from '../../sim/types';
import type { City } from '../state';
import { rounded, sampleLine } from './sandLine';
import type { SandLine, SandMover } from './sandTypes';

/**
 * Inside a works site (the owner, November 29: no vehicle ever vanishes under a picture): the way in from the gate,
 * the stands where vehicles stand where we can see them (a bus bay by the site offices, lorry stands by the stacks
 * and the piles), and work spots lorries move between during the day. The port works' layout matches its picture
 * (`b-gulf-portworks1-0`: the gate in the middle of the south fence, site huts in the south corners, container stacks
 * and sand heaps across the yard); any other site gets the same plan scaled to its lot.
 */
export interface Stand { readonly at: Pt; readonly a: number; readonly bus: boolean }
/** gate: the middle of its fence; inside: the top of the yard's way; low: the row its vehicles leave along. */
export interface Yard { readonly gate: Pt; readonly inside: Pt; readonly stands: readonly Stand[]; readonly low: number }

/**
 * Stands as fractions of the lot (x west to east), all on one row across the yard, nose south to the gate: a vehicle
 * drives up the yard's way, along the top and down into its stand, and leaves forward, round the bottom and out of
 * the gate (no reversing, no turn tighter than it can make: the yard's way keeps every leg long enough for its arc).
 * Lorries stand outermost, by the stacks; buses in the bays beside them, by the site huts.
 */
const SOUTH = Math.PI / 2;
const ROW = 0.55;
const TOP = 0.05;
const LOW = 0.95;
const PLAN: readonly { readonly fx: number; readonly bus: boolean }[] = [
  { fx: 0.06, bus: false }, { fx: 0.94, bus: false }, { fx: 0.15, bus: true }, { fx: 0.85, bus: true }, { fx: 0.24, bus: true }, { fx: 0.76, bus: true },
];
/** Px either side of the yard's way's middle its two lanes run. */
const LANE_OFF = 9;

const lotOf = (c: City, id: number): Lot | undefined => c.lots.find((l) => l.id === id);

/** The site's yard: its gate on the side the way comes from, the stands of the plan inside it. */
export function yardOf(c: City, site: number, from: Pt): Yard | null {
  const l = lotOf(c, site);
  if (!l) return null;
  const x0 = l.gx * CELL, y0 = l.gy * CELL, w = l.w * CELL, h = l.h * CELL;
  // The gate: the middle of the edge nearest where the way ends (the port's land gate is in its south fence).
  const sides: readonly Pt[] = [{ x: x0 + w / 2, y: y0 + h }, { x: x0 + w / 2, y: y0 }, { x: x0, y: y0 + h / 2 }, { x: x0 + w, y: y0 + h / 2 }];
  const gate = [...sides].sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y))[0]!;
  const inside = { x: gate.x, y: y0 + TOP * h };
  const stands = PLAN.map((p) => ({ at: { x: x0 + p.fx * w, y: y0 + ROW * h }, a: SOUTH, bus: p.bus }));
  return { gate, inside, stands, low: y0 + LOW * h };
}

/** The free stand nearest the gate for this kind (a bus in the bay, a lorry at a stand), or the least busy. */
export function standFor(c: City, m: SandMover, y: Yard, not = -1): number {
  const bus = m.kind === 'bus';
  const taken = new Set(c.sand?.movers.filter((o) => o !== m && o.site === m.site && o.stand >= 0).map((o) => o.stand));
  const all = y.stands.map((s, i) => ({ s, i })).filter(({ i }) => i !== not && !taken.has(i));
  // Its own kind's stand first; with those full, any free one (a lorry in an empty bus bay, a bus at a lorry stand).
  const own = all.filter(({ s }) => s.bus === bus);
  const free = own.length > 0 ? own : all;
  const mine = free;
  const pick = (free.length ? free : mine).sort((p, q) => Math.hypot(p.s.at.x - y.gate.x, p.s.at.y - y.gate.y) - Math.hypot(q.s.at.x - y.gate.x, q.s.at.y - y.gate.y));
  return free.length ? pick[0]!.i : -1;
}

/** Up the yard's way (its east lane) to the top, along it, and down into the stand: the way in. */
function wayIn(y: Yard, to: Stand): Pt[] {
  const x = y.gate.x + LANE_OFF;
  return [{ x, y: y.gate.y }, { x, y: y.inside.y }, { x: to.at.x, y: y.inside.y }, to.at];
}

/** Forward out of a stand, along the bottom to the yard's way (its west lane) and out of the gate: the way out. */
function wayOut(y: Yard, from: Stand): Pt[] {
  const x = y.gate.x - LANE_OFF;
  return [from.at, { x: from.at.x, y: y.low }, { x, y: y.low }, { x, y: y.gate.y }];
}

/** From outside the gate to a stand (in), or from a stand to outside the gate (out). */
export function yardLine(y: Yard, outside: Pt, stand: Stand, _kind: VehicleKind, out: boolean): SandLine {
  // The way in turns off the track a lane's width past the gate's middle, the way out joins it before.
  const into = wayIn(y, stand), from = wayOut(y, stand);
  return sampleLine(rounded(out ? [...from, { x: from[from.length - 1]!.x, y: outside.y }, outside] : [outside, { x: into[0]!.x, y: outside.y }, ...into]));
}

/** From one stand to another (a lorry to its next work spot): out along the bottom, up the way, down into the next. */
export function moveLine(y: Yard, from: Stand, to: Stand, _kind: VehicleKind): SandLine {
  const x = y.gate.x;
  return sampleLine(rounded([from.at, { x: from.at.x, y: y.low }, { x, y: y.low }, { x, y: y.inside.y }, { x: to.at.x, y: y.inside.y }, to.at]));
}

/** The plan y over which a vehicle inside a site is drawn: the lot's south edge (above its picture). */
export const drawnAbove = (c: City, site: number): number | undefined => {
  const l = lotOf(c, site);
  return l ? (l.gy + l.h) * CELL : undefined;
};
