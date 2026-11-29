import { CELL } from '../../sim/constants';
import type { Face, Lot, Pt } from '../../sim/types';
import { sizeOf } from '../../sim/vehicleSize';
import type { City } from '../state';
import { ARC_LEAST, KEEP, rounded, sampleLine } from './sandLine';
import type { SandLine, SandMover } from './sandTypes';

/**
 * Where works vehicles stand (the owner, November 29: no vehicle ever vanishes under a picture or drives over a painted
 * one, and a site runs one-way traffic so lorries never reverse): the port's works yard, a patch of open sand beside
 * it (WORKS_YARD), and a Council site's empty lot while it is built. Vehicles come in by the gate on its right-hand
 * lane, go round a one-way loop and leave by the same gate on its other lane:
 *
 *   in at the gate, right along the near leg, up the right leg, left into one of the far lanes (rows of stands: the
 *   innermost is the buses' row), on along it to the left leg, down, along the near leg to the gate and out.
 *
 * Every corner is a 24 px arc (6.8 m), wider than any vehicle's least circle. A far lane is a row of stands one
 * behind the other, filled front first; a vehicle leaves forward once the stands ahead of it are empty, so nobody
 * ever drives through a standing vehicle. The plan is drawn in the gate's own frame (u across, v inward) and turned
 * to the side the gate is on. A lot too small for the loop has no yard: its vehicles stand at the gate, seen.
 */
export interface Stand { readonly at: Pt; readonly a: number; readonly bus: boolean; readonly lane: number; readonly rank: number }
/** A lot's frame: origin at the gate side's corner on the entering vehicle's left, u to its right, v inward. */
interface Frame { readonly o: Pt; readonly u: Pt; readonly v: Pt; readonly w: number; readonly d: number }
/** The loop in the frame: gate lanes, the near legs' v, the side legs' u and the far lanes' v. */
interface Loop { readonly inU: number; readonly outU: number; readonly near: number; readonly left: number; readonly right: number; readonly far: readonly number[] }
export interface Yard { readonly gate: Pt; readonly side: Face; readonly stands: readonly Stand[]; readonly frame: Frame; readonly loop: Loop }

/** Px of every corner's arc: wider than a bus's least circle (R_MIN 18.4), narrow enough for a 3-cell yard. */
const R = 24;
/** Px from the lot's side and back edges to a lane's middle (a lorry is 9 wide). */
const EDGE = 7;
/** Px in from the gate to the near legs (the port's south fence is 27 in: the entry's arc starts inside its gate). */
const NEAR = 38;
/** Px between two far lanes: a lorry 9 wide, 4 clear (a lorry turning out of the next lane swings its tail 3 over). */
const PITCH = 13;
/** Px a stand takes along its lane: a bus is 28 long, 2 clear to the next (three to a lane in a 4-cell yard). */
const STAND = 30;
/** Px a stand keeps clear of the corner arcs at either end of its lane. */
const CLEAR = 2;
const MAX_LANES = 3;

const lotOf = (c: City, id: number): Lot | undefined => c.lots.find((l) => l.id === id);

/** The frame of a lot seen from a gate on `side`. */
function frameOf(l: Lot, side: Face): Frame {
  const x0 = l.gx * CELL, y0 = l.gy * CELL, w = l.w * CELL, h = l.h * CELL;
  if (side === 's') return { o: { x: x0, y: y0 + h }, u: { x: 1, y: 0 }, v: { x: 0, y: -1 }, w, d: h };
  if (side === 'n') return { o: { x: x0 + w, y: y0 }, u: { x: -1, y: 0 }, v: { x: 0, y: 1 }, w, d: h };
  if (side === 'e') return { o: { x: x0 + w, y: y0 + h }, u: { x: 0, y: -1 }, v: { x: -1, y: 0 }, w: h, d: w };
  return { o: { x: x0, y: y0 }, u: { x: 0, y: 1 }, v: { x: 1, y: 0 }, w: h, d: w };
}

/** A frame point in plan px. */
const at = (f: Frame, u: number, v: number): Pt => ({ x: f.o.x + f.u.x * u + f.v.x * v, y: f.o.y + f.u.y * u + f.v.y * v });
/** A plan point's u across the frame. */
const uOf = (f: Frame, p: Pt): number => (p.x - f.o.x) * f.u.x + (p.y - f.o.y) * f.u.y;

/** The side of the lot a point is nearest (the port's picture has its gate in the south fence). */
function sideOf(l: Lot, p: Pt): Face {
  if (l.look === 'portworks') return 's';
  if (l.look === 'worksyard') return 'n';
  const x0 = l.gx * CELL, y0 = l.gy * CELL, x1 = x0 + l.w * CELL, y1 = y0 + l.h * CELL;
  const d: readonly [Face, number][] = [['s', Math.abs(p.y - y1)], ['n', Math.abs(p.y - y0)], ['w', Math.abs(p.x - x0)], ['e', Math.abs(p.x - x1)]];
  return [...d].sort((a, b) => a[1] - b[1])[0]![0];
}

/** The loop for a gate at u = g, or null when the lot has no room for it. */
function loopOf(f: Frame, g: number): Loop | null {
  const inU = g + KEEP, outU = g - KEEP, left = EDGE, right = f.w - EDGE;
  const far: number[] = [];
  // Far lanes from the back edge inward, while a lane's corner still clears the near leg's.
  for (let v = f.d - EDGE; v >= NEAR + 2 * R && far.length < MAX_LANES; v -= PITCH) far.push(v);
  const roomy = far.length > 0 && inU + R <= right - R && outU - R >= left + R && right - left - 2 * R - 2 * CLEAR >= STAND;
  return roomy ? { inU, outU, near: NEAR, left, right, far } : null;
}

/** The stands of every far lane, front (the way out) first; the innermost lane is the bus bay when there are two or more. */
function standsOf(f: Frame, loop: Loop): Stand[] {
  const a = Math.atan2(-f.u.y, -f.u.x);
  const out: Stand[] = [];
  loop.far.forEach((v, lane) => {
    const bus = loop.far.length > 1 && lane === loop.far.length - 1;
    for (let rank = 0; ; rank++) {
      const u = loop.left + R + CLEAR + STAND / 2 + rank * STAND;
      if (u + STAND / 2 > loop.right - R - CLEAR) break;
      out.push({ at: at(f, u, v), a, bus, lane, rank });
    }
  });
  return out;
}

/** The site's yard, its gate where its way ends (`gate`, on the lot's edge), or null with no room for a loop. */
export function yardOf(c: City, site: number, gate: Pt): Yard | null {
  const l = lotOf(c, site);
  return l ? yardOfLot(l, gate) : null;
}

/** Has a lot room for a yard's loop with its gate in the middle of some side (its works vehicles can stand inside)? */
export function hasYard(l: Lot): boolean {
  return (['s', 'n', 'e', 'w'] as const).some((side) => { const f = frameOf(l, side); return loopOf(f, f.w / 2) !== null; });
}

/** A lot's yard for a gate at `gate`. */
function yardOfLot(l: Lot, gate: Pt): Yard | null {
  const side = sideOf(l, gate);
  const frame = frameOf(l, side);
  const loop = loopOf(frame, Math.max(0, Math.min(frame.w, uOf(frame, gate))));
  return loop ? { gate: at(frame, uOf(frame, gate), 0), side, stands: standsOf(frame, loop), frame, loop } : null;
}

/** Movers of this site holding a stand (driving to it or standing at it; not those already leaving). */
const holders = (c: City, m: SandMover): SandMover[] =>
  (c.sand?.movers ?? []).filter((o) => o !== m && o.site === m.site && o.stand >= 0 && (o.phase === 'yard' || o.phase === 'site'));

/** The stand a lane offers a newcomer: the one just behind its rearmost holder (nobody drives through a standing vehicle). */
function laneOffer(y: Yard, held: readonly Stand[], lane: number): number {
  const rear = Math.max(-1, ...held.filter((s) => s.lane === lane).map((s) => s.rank));
  return y.stands.findIndex((s) => s.lane === lane && s.rank === rear + 1);
}

/**
 * A stand for a newcomer, or -1 (it waits at the gate, seen). Its own kind's lanes first (buses in the bus bay); among
 * the lanes, one where everybody ahead leaves before it does (it never waits behind them), the fullest such lane.
 */
export function standFor(c: City, m: SandMover, y: Yard): number {
  const hs = holders(c, m);
  const held = hs.map((o) => y.stands[o.stand]!).filter(Boolean);
  const lanes = [...new Set(y.stands.map((s) => s.lane))];
  const offers = lanes.map((lane) => ({ lane, i: laneOffer(y, held, lane), last: Math.max(-Infinity, ...hs.filter((o) => y.stands[o.stand]?.lane === lane).map((o) => o.leaveAt)) }))
    .filter((o) => o.i >= 0);
  const bus = m.kind === 'bus';
  const own = offers.filter((o) => y.stands[o.i]!.bus === bus);
  const pool = own.length > 0 ? own : offers;
  // Never behind someone who leaves later; else the shortest wait. Then the fullest lane (the others stay free).
  const wait = (o: { last: number }): number => Math.max(0, o.last - m.leaveAt);
  const best = [...pool].sort((p, q) => wait(p) - wait(q) || y.stands[q.i]!.rank - y.stands[p.i]!.rank)[0];
  return best ? best.i : -1;
}

/** May the vehicle at stand `i` drive off: nobody stands ahead of it in its lane? */
export function aheadClear(c: City, m: SandMover, y: Yard): boolean {
  const mine = y.stands[m.stand];
  if (!mine) return true;
  return holders(c, m).every((o) => { const s = y.stands[o.stand]; return !s || s.lane !== mine.lane || s.rank > mine.rank; });
}

/** A frame point's v, in from the gate. */
const vOf = (f: Frame, p: Pt): number => (p.x - f.o.x) * f.v.x + (p.y - f.o.y) * f.v.y;

/** Px along a vehicle's way out at which it waits, its front short of the lanes' join, while another holds the join. */
export const joinStop = (y: Yard, s: Stand, len: number): number => Math.max(0, standU(y, s) - (y.loop.left + R) - len / 2 - JOIN_GAP);
/** Px a vehicle waiting for the join keeps short of its lane's corner (clear of a tail swinging out of the next lane). */
const JOIN_GAP = 10;

/** A vehicle leaving holds the join from its stop on until it is down on the near leg. */
function holdsJoin(y: Yard, o: SandMover): boolean {
  const s = y.stands[o.stand];
  return o.phase === 'back' && s !== undefined && o.s > joinStop(y, s, sizeOf(o.kind).len) + 0.5 && vOf(y.frame, o) > y.loop.near + R / 2;
}

/**
 * May a vehicle leaving go on into the join of the far lanes: nobody else leaving holds it, bar one ahead of it in
 * its own lane (it follows). One at a time there, as a banksman sends them, so two lanes never meet where they join.
 */
export function joinFree(c: City, m: SandMover, y: Yard): boolean {
  const mine = y.stands[m.stand];
  return (c.sand?.movers ?? []).every((o) => o === m || o.site !== m.site || !holdsJoin(y, o)
    || (mine !== undefined && y.stands[o.stand]?.lane === mine.lane));
}

/** A line through frame points, every corner a yard arc. */
function frameLine(y: Yard, pts: readonly (readonly [number, number])[], lead: readonly Pt[] = []): SandLine {
  return sampleLine(rounded([...lead, ...pts.map(([u, v]) => at(y.frame, u, v))], false, ARC_LEAST, R));
}

/** The u of a stand along its lane. */
const standU = (y: Yard, s: Stand): number => uOf(y.frame, s.at);

/** In: from the gate (or from where it turned off the street) up the gate's right lane, round to the stand's lane, along it to the stand. */
export function lineIn(y: Yard, from: Pt, s: Stand): SandLine {
  const { inU, near, right, far } = y.loop;
  const v = far[s.lane]!;
  // From the street (not at the gate's lane yet) it turns in square: along its lane to the gate's lane, then in.
  const lead = Math.hypot(from.x - at(y.frame, inU, 0).x, from.y - at(y.frame, inU, 0).y) > 2 ? [from, approach(y, from)] : [];
  const start: (readonly [number, number])[] = lead.length ? [] : [[inU, 0]];
  return frameLine(y, [...start, [inU, near], [right, near], [right, v], [standU(y, s), v]], lead);
}

/** The point on the gate's right lane level with a vehicle on the street: where its square turn in has its corner. */
function approach(y: Yard, from: Pt): Pt {
  const f = y.frame;
  const v = (from.x - f.o.x) * f.v.x + (from.y - f.o.y) * f.v.y;
  return at(f, y.loop.inU, Math.min(0, v));
}

/** Out: forward along its lane, down the left leg, along the near leg and out of the gate on its other lane. */
export function lineOut(y: Yard, s: Stand): SandLine {
  const { outU, near, left, far } = y.loop;
  const v = far[s.lane]!;
  return frameLine(y, [[standU(y, s), v], [left, v], [left, near], [outU, near], [outU, 0]]);
}

/** Where a vehicle leaving the yard stands at the gate (its out line's end). */
export const gateOut = (y: Yard): Pt => at(y.frame, y.loop.outU, 0);

/** The plan y over which a vehicle inside a site is drawn: the lot's south edge (above its picture). */
export const drawnAbove = (c: City, site: number): number | undefined => {
  const l = lotOf(c, site);
  return l ? (l.gy + l.h) * CELL : undefined;
};
