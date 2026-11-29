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
export interface Stand { readonly at: Pt; readonly a: number; readonly rank: number }
export interface Bay {
  readonly site: number; readonly bus: boolean; readonly stands: readonly Stand[];
  /** The way the line faces along x (buses west, lorries east). */
  readonly dir: 1 | -1;
  /** Plan px: the track's middle, the line's lane, where the way in ends, the way in's corner, the way out's corner. */
  readonly trackY: number; readonly laneY: number; readonly entryX: number; readonly turnX: number; readonly exitX: number;
  readonly gate: Pt;
}

/** Px of every arc: wider than a bus's least circle (R_MIN 18.4). */
const R = 24;
/** Px a stand takes along the line, by kind (a bus 28 long, a lorry 24, a little clear between). */
const PITCH = { bus: 31, lorry: 27 } as const;
/** Px between the line's rear stand and the gate's axis (a lorry leaving swings up there). */
const REAR_CLEAR = 40;

/** Is this lot one of the works' lines beside the port's gate? */
export const isBay = (l: Lot | undefined): boolean => l?.look === 'worksyard';

/** The port works' gate, the middle of its south fence (its picture's gate), while it is being built. */
export function worksGatePt(c: City): Pt | null {
  const p = c.lots.find((l) => l.look === 'portworks');
  return p ? { x: (p.gx + p.w / 2) * CELL, y: (p.gy + p.h) * CELL } : null;
}

/** A line's geometry from its lot and the gate: west of the gate's axis it is the buses', east of it the lorries'. */
export function bayOf(c: City, site: number): Bay | null {
  const l = c.lots.find((x) => x.id === site);
  const gate = worksGatePt(c);
  if (!l || !isBay(l) || !gate) return null;
  const x0 = l.gx * CELL, x1 = (l.gx + l.w) * CELL;
  const bus = x1 <= gate.x + 1;
  const dir: 1 | -1 = bus ? -1 : 1;
  const trackY = (l.gy - 1) * CELL, laneY = (l.gy + 0.5) * CELL;
  const entryX = bus ? gate.x - 50 : gate.x - 12;
  const turnX = bus ? gate.x + 14 : gate.x + 20;
  const exitX = bus ? x0 + 60 : x1 - 40;
  const pitch = bus ? PITCH.bus : PITCH.lorry;
  const half = sizeOf(bus ? 'bus' : 'truck').len / 2;
  // From the front (by the way out's corner) back towards the way in's corner, short of the gate's axis for buses.
  const first = exitX - dir * (R + 2 + half);
  const last = bus ? Math.min(turnX - R - 2 - half, gate.x - REAR_CLEAR) : turnX + R - 1 + half;
  const stands: Stand[] = [];
  for (let k = 0, x = first; dir === -1 ? x <= last : x >= last; k++, x -= dir * pitch) stands.push({ at: { x, y: laneY }, a: bus ? Math.PI : 0, rank: k });
  return { site, bus, dir, stands, trackY, laneY, entryX, turnX, exitX, gate };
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
  const y = b.trackY + KEEP;
  return line([from, { x: b.turnX, y }, { x: b.turnX, y: b.laneY }, s.at]);
}

/** Out of the line: forwards from its stand to the line's front, where it turns up to the track (lineUp). */
export function lineBack(b: Bay, s: Stand): SandLine {
  return line([s.at, frontOf(b)]);
}

/** The line's front: where a vehicle leaving stands before it turns up onto the track. */
export const frontOf = (b: Bay): Pt => ({ x: b.exitX - b.dir * (R + 1), y: b.laneY });

/** From the line's front up onto the track's westbound side, heading west (then on as the way home goes). */
export function lineUp(b: Bay): Pt[] {
  const y = b.trackY - KEEP;
  return rounded([frontOf(b), { x: b.exitX, y: b.laneY }, { x: b.exitX, y }, { x: b.exitX - R - 16, y }], false, ARC_LEAST, R);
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
  const s = b.stands[b.stands.length - 1];
  return s ? [[{ x: b.entryX, y: b.trackY }, { x: b.turnX, y: b.trackY }, { x: b.turnX, y: b.laneY }, s.at], lineUp(b)] : [];
}

/** The plan y over which a vehicle in a line is drawn: the lot's south edge. */
export const drawnAbove = (c: City, site: number): number | undefined => {
  const l = c.lots.find((x) => x.id === site);
  return l ? (l.gy + l.h) * CELL : undefined;
};
