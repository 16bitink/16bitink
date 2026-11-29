import { CELL } from '../../sim/constants';
import type { Face, Lot, Pt } from '../../sim/types';
import type { Block } from '../geometry';
import { sizeOf } from '../../sim/vehicleSize';
import { MATERIALS, STAGES, storeysOf, type Material } from './recipes';
import { stageAt, type SiteState } from './site';

/**
 * A site's yard, generated from its lot and the side it faces (docs/inkroad-construction-research.md "Street-edge site
 * layout"): a strip of plain sand between the lot and its street, never over the lot's picture. In it a gate, a
 * pull-through delivery bay whose stands are parallel to the frontage and face the way out, a stockpile area by the gate,
 * a crew drop-off at the kerb by the pedestrian gate, and for a big site a tower crane's base inside the fence.
 * Positions are plan px; angles radians. Part B draws the parts from the slots; part A only lays them out.
 */
export interface YardStand { readonly at: Pt; readonly a: number; readonly rank: number }
export interface Yard {
  readonly lot: number;
  readonly face: Face;
  /** The yard's ground in cells (growth never builds on it). */
  readonly ground: Block;
  readonly gate: Pt; readonly walkGate: Pt;
  /** The bay's lane: in at `enter`, out forwards at `exit`; the stands lie along it. */
  readonly enter: Pt; readonly exit: Pt; readonly stands: readonly YardStand[];
  readonly stockpile: { readonly at: Pt; readonly w: number; readonly h: number };
  readonly dropOff: Pt;
  readonly crane?: Pt;
}

export type PartKind = 'fence' | 'gate' | 'cabin' | 'stockpile' | 'stack' | 'frame' | 'scaffold' | 'crane';
/** One slot of the kit of parts, with the state its picture needs. */
export interface PartSlot {
  readonly kind: PartKind;
  readonly at: Pt;
  readonly a: number;
  /** Stockpiles and stacks: which material and how full (0..1). */
  readonly material?: Material;
  readonly fill?: number;
  /** Frame cells: floors standing of `floors`. */
  readonly built?: number;
  readonly floors?: number;
  /** Frame cells: the share (0..1) of the floor going up already poured. */
  readonly filled?: number;
  /** Scaffold: shown while the envelope goes up. Crane: the jib's target angle. */
  readonly shown?: boolean;
  readonly jib?: number;
}

/** Px of the yard's depth out from the lot's edge (blocks stand two rows from their street's line). */
const DEPTH = CELL;
/** Px between stands along the bay: a lorry and room to pull out round the one ahead. */
const PITCH = sizeOf('truck').len + 10;
/** Storeys from which a site gets a tower crane; lower ones are served by a lorry crane or a forklift. */
export const CRANE_STOREYS = 3;

/** Does a site rise high enough for a tower crane? */
export const hasCrane = (s: Pick<SiteState, 'recipe' | 'toLevel'>): boolean => storeysOf(s.recipe, s.toLevel) >= CRANE_STOREYS;

interface Frame { readonly o: Pt; readonly u: Pt; readonly n: Pt; readonly len: number }

/** The lot's front edge as a frame: its start, the way along it, the way out to the street, its length. */
function frameOf(l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>, face: Face): Frame {
  const x0 = l.gx * CELL, y0 = l.gy * CELL, x1 = (l.gx + l.w) * CELL, y1 = (l.gy + l.h) * CELL;
  if (face === 's') return { o: { x: x0, y: y1 }, u: { x: 1, y: 0 }, n: { x: 0, y: 1 }, len: x1 - x0 };
  if (face === 'n') return { o: { x: x0, y: y0 }, u: { x: 1, y: 0 }, n: { x: 0, y: -1 }, len: x1 - x0 };
  if (face === 'e') return { o: { x: x1, y: y0 }, u: { x: 0, y: 1 }, n: { x: 1, y: 0 }, len: y1 - y0 };
  return { o: { x: x0, y: y0 }, u: { x: 0, y: 1 }, n: { x: -1, y: 0 }, len: y1 - y0 };
}

/** A point at `u` along the front and `v` out from it (negative v: inside the lot). */
const at = (f: Frame, u: number, v: number): Pt => ({ x: f.o.x + f.u.x * u + f.n.x * v, y: f.o.y + f.u.y * u + f.n.y * v });

/** The yard's ground: one row of cells along the front, outside the lot. */
function groundOf(l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>, face: Face): Block {
  if (face === 's') return { gx: l.gx, gy: l.gy + l.h, w: l.w, h: 1 };
  if (face === 'n') return { gx: l.gx, gy: l.gy - 1, w: l.w, h: 1 };
  if (face === 'e') return { gx: l.gx + l.w, gy: l.gy, w: 1, h: l.h };
  return { gx: l.gx - 1, gy: l.gy, w: 1, h: l.h };
}

/** The yard of a lot facing a side (any size, any side); `crane`: a tower crane's base inside the fence. */
export function yardOf(l: Pick<Lot, 'id' | 'gx' | 'gy' | 'w' | 'h' | 'face'>, crane: boolean): Yard {
  const face = l.face ?? 's';
  const f = frameOf(l, face);
  const lane = DEPTH * 0.6, a = Math.atan2(f.u.y, f.u.x);
  const half = sizeOf('truck').len / 2;
  const stands: YardStand[] = [];
  // From the exit end back towards the gate: the front stand is nearest the way out, so a lorry leaves forwards.
  for (let k = 0, u = f.len - half - 4; u - half >= f.len * 0.3; k++, u -= PITCH) stands.push({ at: at(f, u, lane), a, rank: k });
  return {
    lot: l.id, face, ground: groundOf(l, face),
    gate: at(f, f.len * 0.3, 0), walkGate: at(f, f.len * 0.12, 0),
    enter: at(f, -CELL * 0.5, lane), exit: at(f, f.len + CELL * 0.5, lane), stands,
    stockpile: { at: at(f, f.len * 0.15, DEPTH * 0.2), w: f.len * 0.2, h: DEPTH * 0.25 },
    dropOff: at(f, f.len * 0.12, DEPTH * 0.95),
    ...(crane ? { crane: at(f, f.len - CELL * 0.4, -CELL * 0.4) } : {}),
  };
}

/** Is a point inside the lot (its picture)? */
export const overLot = (l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>, p: Pt, margin = 0): boolean =>
  p.x > l.gx * CELL + margin && p.x < (l.gx + l.w) * CELL - margin && p.y > l.gy * CELL + margin && p.y < (l.gy + l.h) * CELL - margin;

// ---------------------------------------------------------------- the kit of parts' slots

const FLOORS_PER_LEVEL = [0, 2, 4, 7, 12] as const;
/** A stockpile or stack is drawn full at this many real units (a few lorries' worth). */
const FULL: Readonly<Record<Material, number>> = { concrete: 0, steel: 100, blocks: 7500, aggregate: 200, cement: 100, cabins: 10, asphalt: 200 };
const PILED = new Set<Material>(['aggregate', 'asphalt']);

/** Fence panels round the lot, a cell's edge each, the gate's panel left out. */
function fence(l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>, y: Yard): PartSlot[] {
  const out: PartSlot[] = [];
  const x0 = l.gx * CELL, y0 = l.gy * CELL, x1 = (l.gx + l.w) * CELL, y1 = (l.gy + l.h) * CELL;
  for (let x = x0; x < x1; x += CELL) out.push({ kind: 'fence', at: { x: x + CELL / 2, y: y0 }, a: 0 }, { kind: 'fence', at: { x: x + CELL / 2, y: y1 }, a: 0 });
  for (let yy = y0; yy < y1; yy += CELL) out.push({ kind: 'fence', at: { x: x0, y: yy + CELL / 2 }, a: Math.PI / 2 }, { kind: 'fence', at: { x: x1, y: yy + CELL / 2 }, a: Math.PI / 2 });
  return out.filter((p) => Math.hypot(p.at.x - y.gate.x, p.at.y - y.gate.y) > CELL / 2 - 1);
}

/** The footprint's frame grid: a column per cell, floors rising with the frame stage. */
function frameGrid(l: Pick<Lot, 'gx' | 'gy' | 'w' | 'h'>, s: SiteState): PartSlot[] {
  const floors = FLOORS_PER_LEVEL[Math.min(4, Math.max(1, s.toLevel))] ?? 2;
  const st = stageAt(s);
  const i = STAGES.indexOf(st), frameAt = STAGES.indexOf('frame');
  const share = s.recipe.shares, before = share.fenced + share.foundations;
  const exact = i < frameAt ? 0 : i > frameAt ? floors : floors * Math.min(1, (s.progress - before) / Math.max(1e-6, share.frame));
  const built = Math.floor(exact);
  // The floor going up fills as it is poured: the share of its slab cast so far.
  const filled = built < floors ? exact - built : 0;
  const out: PartSlot[] = [];
  for (let gy = l.gy; gy < l.gy + l.h; gy++) for (let gx = l.gx; gx < l.gx + l.w; gx++) out.push({ kind: 'frame', at: { x: (gx + 0.5) * CELL, y: (gy + 0.5) * CELL }, a: 0, built, floors, filled });
  return out;
}

/** Every part slot of a site with its state now: fence and gate, cabins, stockpiles and stacks, frame, scaffold, crane. */
export function partSlots(l: Pick<Lot, 'id' | 'gx' | 'gy' | 'w' | 'h' | 'face'>, s: SiteState): PartSlot[] {
  const y = yardOf(l, hasCrane(s));
  const st = stageAt(s);
  const mats = MATERIALS.filter((m) => FULL[m] > 0 && s.recipe.materials[m] > 0);
  const step = y.stockpile.w / Math.max(1, mats.length);
  const a = Math.atan2(y.exit.y - y.enter.y, y.exit.x - y.enter.x);
  const piles = mats.map((m, k): PartSlot => ({
    kind: PILED.has(m) ? 'stockpile' : 'stack', material: m, fill: Math.min(1, s.stock[m] / FULL[m]), a,
    at: { x: y.stockpile.at.x + Math.cos(a) * step * k, y: y.stockpile.at.y + Math.sin(a) * step * k },
  }));
  const cabin: PartSlot = { kind: 'cabin', at: { x: y.walkGate.x - Math.cos(a) * CELL * 0.3, y: y.walkGate.y - Math.sin(a) * CELL * 0.3 }, a };
  const scaffold: PartSlot[] = [{ kind: 'scaffold', at: { x: (l.gx + l.w / 2) * CELL, y: (l.gy + l.h / 2) * CELL }, a: 0, shown: st === 'envelope' || st === 'fitout' }];
  const crane: PartSlot[] = y.crane ? [{ kind: 'crane', at: y.crane, a: 0, jib: Math.atan2(y.stockpile.at.y - y.crane.y, y.stockpile.at.x - y.crane.x) }] : [];
  return [...fence(l, y), { kind: 'gate', at: y.gate, a }, cabin, ...piles, ...frameGrid(l, s), ...scaffold, ...crane];
}
