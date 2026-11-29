import { CELL } from '../../sim/constants';
import type { Lot, Pt } from '../../sim/types';
import { sizeOf } from '../../sim/vehicleSize';
import type { City } from '../state';
import { ARC_LEAST, KEEP, rounded, sampleLine } from './sandLine';
import type { SandLine, SandMover } from './sandTypes';

/**
 * Where the works' vehicles stand (the owner, November 29: "nobody parks like this on an empty field"): right beside
 * the port's gate, in a line along the street side of the track, each facing the way it will leave, each next to the
 * one before. Buses drop their crews at the gate, swing round on the open sand past it and pull up in the bus line west
 * of the gate's axis, nose to tail towards the highway, and leave forwards up onto the track. Lorries pull off the track
 * just past the gate into the delivery spot east of the axis, stand nose to tail while they unload, and leave forwards
 * round the spot's far end back onto the track (their way out never crosses the way in). A line fills from its front
 * (the way out); a vehicle leaves once nobody stands ahead of it. Every arc is 24 px (6.8 m), wider than
 * any vehicle's least circle; nobody laps a yard, reverses or turns in place. The lots are BUS_LINE and DELIVERY_SPOT.
 */
export interface Stand {
  readonly at: Pt; readonly a: number; readonly rank: number;
  /** A place in the lorry holding area: it waits there for a stand and unloads nothing (it moves up when one frees). */
  readonly wait?: boolean;
}
export interface Bay {
  readonly site: number; readonly bus: boolean; readonly stands: readonly Stand[];
  /** The way the line faces along x: west, towards the highway, for both lines. */
  readonly dir: 1 | -1;
  /** A pull-through (the lorries'): every stand has its own way out forwards, so they leave in any order. */
  readonly pull: boolean;
  /** Plan x on the track by the gate where a lorry waits while every stand and the place by the swing round are taken. */
  readonly holdX?: number;
  /** Plan y of the lorries' way in on the open sand south of the street (off its lane at once, clear of the entrance's junction). */
  readonly inY?: number;
  /** Plan x where the way to a holding-area place swings round into the lane (the area's east end). */
  readonly holdTurnX?: number;
  /** Plan px: the track's middle, the line's lane, where the way in ends, the way in's corner, the way out's corner. */
  readonly trackY: number; readonly laneY: number; readonly entryX: number; readonly turnX: number; readonly exitX: number;
  readonly gate: Pt;
}

/** Px of every arc: wider than a bus's least circle (R_MIN 18.4). */
const R = 24;
/** Px a stand takes along the line, by kind: a bus 28 long nose to tail; a lorry 26 and room to pull out round the one ahead. */
const PITCH = { bus: 31, lorry: 48 } as const;
/** Px ahead of a lorry's stand where its way out turns up to the track (its first arc starts at once). */
const PULL_OUT = 36;
/** Px from the delivery spot's west edge to its front stand (its way out clear of the buses' swing round at the gate), and
 * from its east edge to where lorries swing round into it. */
const SPOT_FRONT = 90;
const SPOT_TURN = 12;
/** Px of track between where a lorry waits for a stand and its swing round into the spot. */
const WAIT_RUN = 4;
/** Px between the line's rear stand and the gate's axis (a lorry leaving swings up there). */
const REAR_CLEAR = 40;
/** Cells at the delivery spot's east end that are the entrance's lorry holding area (across from the access road's foot). */
export const HOLD_CELLS = 5;
/** Px a waiting lorry takes in the holding area: nose to tail, a lorry's length and a gap (nobody pulls out from there). */
const HOLD_PITCH = 32;
/** Px between where the way in leaves the street's lane and where it is down on the open sand (one gentle diagonal). */
const OFF_RUN = 48;

/** Is this lot one of the works' lines beside the port's gate? */
export const isBay = (l: Lot | undefined): boolean => l?.look === 'worksyard';

/** The port's landside entrance on the highway row (the access road's foot), plan px; null without one. */
export function entrancePt(c: City): Pt | null {
  const e = c.def.growth?.works.entrance;
  return e && c.lots.some((l) => l.look === 'portworks') ? { x: e[0] * CELL, y: e[1] * CELL } : null;
}

/** The works' yard gate, where crews get off and walk to the port's entrance: south of the highway row's band. */
export function worksGatePt(c: City): Pt | null {
  const g = c.def.growth?.works.yardGate;
  return g && entrancePt(c) ? { x: g[0] * CELL, y: g[1] * CELL } : null;
}

/** A line's geometry from its lot and the gate: west of the gate's axis it is the buses', east of it the lorries'. */
export function bayOf(c: City, site: number): Bay | null {
  const l = c.lots.find((x) => x.id === site);
  const gate = worksGatePt(c);
  if (!l || !isBay(l) || !gate) return null;
  // The track runs along the highway row, a cell north of the gate (the band between is open sand).
  const trackY = gate.y - CELL;
  return (l.gx + l.w) * CELL <= gate.x + 1 ? busLine(site, l, gate, trackY) : deliverySpot(site, l, gate, trackY);
}

/** The buses' line: in round the gate's axis, nose to tail west towards the highway, out at its west end. */
function busLine(site: number, l: Lot, gate: Pt, trackY: number): Bay {
  const x0 = l.gx * CELL;
  const laneY = (l.gy + 0.5) * CELL;
  const entryX = gate.x - 50, turnX = gate.x + 14, exitX = x0 + 60;
  const half = sizeOf('bus').len / 2;
  // From the front (by the way out's corner) back towards the way in's corner, short of the gate's axis.
  const first = exitX + R + 2 + half;
  const last = Math.min(turnX - R - 2 - half, gate.x - REAR_CLEAR);
  const stands: Stand[] = [];
  for (let k = 0, x = first; x <= last; k++, x += PITCH.bus) stands.push({ at: { x, y: laneY }, a: Math.PI, rank: k });
  return { site, bus: true, dir: -1, pull: false, stands, trackY, laneY, entryX, turnX, exitX, gate };
}

/**
 * The lorries' delivery spot east of the gate: along the track past the gate, round at the spot's east end and west
 * into a stand, facing the highway, a lorry's length and its pull-out apart; each leaves forwards on its own way.
 */
function deliverySpot(site: number, l: Lot, gate: Pt, trackY: number): Bay {
  const x0 = l.gx * CELL, x1 = (l.gx + l.w) * CELL;
  const spotEnd = x1 - HOLD_CELLS * CELL;
  const laneY = (l.gy + 0.5) * CELL;
  const turnX = spotEnd - SPOT_TURN, holdTurnX = x1 - SPOT_TURN;
  const half = sizeOf('truck').len / 2;
  const stands: Stand[] = [];
  for (let k = 0, x = x0 + SPOT_FRONT; x + half + 2 <= turnX - R; k++, x += PITCH.lorry) stands.push({ at: { x, y: laneY }, a: Math.PI, rank: k });
  // Behind them, in the same lane, the holding area's places: a lorry with no stand waits there, off the street.
  for (let x = spotEnd + half + 4; x + half + 2 <= holdTurnX - R; x += HOLD_PITCH) stands.push({ at: { x, y: laneY }, a: Math.PI, rank: stands.length, wait: true });
  // A lorry waits for a place just short of the swing round, east of every way out (nobody leaving waits for it).
  const entryX = turnX - R - WAIT_RUN;
  return { site, bus: false, dir: -1, pull: true, inY: laneY - 2 * R, holdTurnX, stands, trackY, laneY, entryX, turnX, exitX: x0 + SPOT_FRONT - PULL_OUT, gate };
}

/** Vehicles of this line holding a stand (driving to it or standing at it; not those already leaving). */
const holders = (c: City, m: SandMover): SandMover[] =>
  (c.sand?.movers ?? []).filter((o) => o !== m && o.site === m.site && o.stand >= 0 && (o.phase === 'yard' || o.phase === 'site'));

/** The stand for a newcomer: just behind the line's rearmost holder (each next to the one before), or -1 (it waits). */
export function standFor(c: City, m: SandMover, b: Bay): number {
  const rear = Math.max(-1, ...holders(c, m).map((o) => o.stand));
  return rear + 1 < b.stands.length ? rear + 1 : -1;
}

/** May it drive off: nobody stands ahead of it in the line (it leaves forwards through the empty stands)? */
export function aheadClear(c: City, m: SandMover): boolean {
  return holders(c, m).every((o) => o.stand > m.stand);
}

/** A line through points, its corners the line's arcs. */
const line = (pts: readonly Pt[]): SandLine => sampleLine(rounded(pts, false, ARC_LEAST, R));

/** In: on along the track, off it on the open sand to the line's lane (a bus round to face west), along to its stand. */
export function lineIn(b: Bay, from: Pt, s: Stand): SandLine {
  // Off the street's lane it keeps the lane's line to the turn (the track's side is a few px off it).
  const y = Math.abs(from.y - (b.trackY + KEEP)) < KEEP ? from.y : b.trackY + KEEP;
  // To a holding-area place: a few px on along the lane (it sets off on its heading), down onto the open sand south
  // of the entrance's junction, east to the area's end and round into the lane (a stand: round at the spot's end).
  if (s.wait && b.inY !== undefined && b.holdTurnX !== undefined) {
    return line([from, { x: from.x + R, y: from.y }, { x: from.x + R + OFF_RUN, y: b.inY }, { x: b.holdTurnX, y: b.inY }, { x: b.holdTurnX, y: b.laneY }, s.at]);
  }
  return line([from, { x: b.turnX, y }, { x: b.turnX, y: b.laneY }, s.at]);
}

/** Out of the line: forwards from its stand to the line's front, where it turns up to the track (lineUp). */
export function lineBack(b: Bay, s: Stand): SandLine {
  return line([s.at, frontOf(b)]);
}

/** The line's front: where a vehicle leaving stands before it turns up onto the track. */
export const frontOf = (b: Bay): Pt => ({ x: b.exitX - b.dir * (R + 1), y: b.laneY });

/**
 * Where a vehicle leaving starts and where it turns up to the track: from its own stand, a lorry just ahead of it, a bus
 * at the line's front (straight on through the empty stands ahead, never stopping there: the buses leave in a convoy).
 */
export function outOf(b: Bay, s?: Stand): { readonly from: Pt; readonly x: number } {
  if (!s) return { from: frontOf(b), x: b.exitX };
  return { from: s.at, x: b.pull ? s.at.x + b.dir * PULL_OUT : b.exitX };
}

/** From the line's front up onto the track's westbound side, heading west (then on as the way home goes). */
export function lineUp(b: Bay, s?: Stand): Pt[] {
  const y = b.trackY - KEEP, o = outOf(b, s);
  return rounded([o.from, { x: o.x, y: b.laneY }, { x: o.x, y }, { x: o.x - R - 16, y }], false, ARC_LEAST, R);
}

/** Px along a bus's way in where it stops by the port's gate while its crew get off (nearest the gate). */
export function dropOn(b: Bay, l: SandLine): number | undefined {
  if (!b.bus) return undefined;
  let best = -1, d = Infinity;
  for (let k = 0; k < l.xs.length; k++) { const e = Math.hypot(l.xs[k]! - b.gate.x, l.ys[k]! - b.gate.y); if (e < d) { d = e; best = k; } }
  return best > 0 ? (best / (l.xs.length - 1)) * l.len : undefined;
}

/** Today's lines of a bay as centre lines (scenery keeps off them). */
export function bayLines(b: Bay): Pt[][] {
  const s = b.pull ? b.stands[0] : b.stands[b.stands.length - 1];
  const ups = b.pull ? b.stands.filter((x) => !x.wait).map((x) => lineUp(b, x)) : [lineUp(b)];
  const hold = b.inY === undefined || b.holdTurnX === undefined ? []
    : [[{ x: b.entryX, y: b.trackY }, { x: b.entryX + R + OFF_RUN, y: b.inY }, { x: b.holdTurnX, y: b.inY }, { x: b.holdTurnX, y: b.laneY }, { x: b.turnX, y: b.laneY }]];
  return s ? [[{ x: b.entryX, y: b.trackY }, { x: b.turnX, y: b.trackY }, { x: b.turnX, y: b.laneY }, s.at], ...hold, ...ups] : [];
}

/** The plan y over which a vehicle in a line is drawn: the lot's south edge. */
export const drawnAbove = (c: City, site: number): number | undefined => {
  const l = c.lots.find((x) => x.id === site);
  return l ? (l.gy + l.h) * CELL : undefined;
};
