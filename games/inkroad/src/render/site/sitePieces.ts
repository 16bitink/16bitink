import { CELL } from '../../sim/constants';
import type { Lot, Pt } from '../../sim/types';
import type { SiteView } from '../../city/build/view';
import type { PartSlot } from '../../city/build/yard';
import { RISE, TILT } from '../projection';
import { BAY_STOREY, JIB_PIVOT, MAST_LATTICE, MAST_SEAT, PART_W, partHeight, type PartName } from './kit';

/**
 * A construction site drawn from its part slots (src/city/build/yard.ts `partSlots`) and its state (docs/inkroad-design.md
 * "A site is built from parts"): fence and gate, the office cabin, stockpiles sized by stock, stacks by stock, the frame
 * rising floor by floor, scaffold while the envelope goes up, the crane on big sites, soft ground decals. Pure: the
 * layer (src/render/upright/siteParts.ts) only turns pieces into images, so tests check what is drawn.
 */
export interface Piece {
  /** Stable per site and slot, so the layer updates an image in place. */
  readonly id: string;
  readonly part: PartName;
  /** Plan px: an upright part's foot, a decal's centre, the jib's pivot. */
  readonly x: number; readonly y: number;
  /** Plan px wide (even scale). */
  readonly w: number;
  /** Plan px above the ground (floors, the jib's seat). */
  readonly z?: number;
  /** Plan y it sorts by, back to front (default its foot's y). */
  readonly sort?: number;
  /** Drawn in plan on the ground (a decal) or in plan at height (the jib), turned by `rot` (plan radians). */
  readonly plan?: 'ground' | 'high';
  readonly rot?: number;
  /** Rows (0..1 of the picture, top to bottom) drawn of it: a mast's lattice section. */
  readonly crop?: readonly [number, number];
  /** The hook: the plan z its cable hangs from, the mast it hangs off and how far out (the layer follows the turning jib). */
  readonly hang?: number;
  readonly pivot?: Pt;
  readonly reach?: number;
}

type LotBox = Pick<Lot, 'id' | 'gx' | 'gy' | 'w' | 'h' | 'level' | 'face'>;

/** Screen px a frame may rise at most (about the tallest finished picture's height). */
const FRAME_TOP = 110;
/** Px between pieces of a stack set side by side. */
const STACK_GAP = 1;

/** Every piece of a site now. A level on an open block draws only what stands outside its lot (never over its picture). */
export function sitePieces(v: SiteView, lot: LotBox): Piece[] {
  const inside = !v.grows && lot.level === 0;
  const parts = [...v.slots.flatMap((p, i) => piecesOf(v, lot, p, i)), ...yardRow(v, lot)];
  return [...decals(v, lot, inside), ...(inside ? parts : parts.filter((p) => !onOrIn(lot, p)))];
}

/** Is a point on the lot's edge or inside it (a part there would stand over an open block's picture)? */
const onOrIn = (l: LotBox, p: Pt): boolean =>
  p.x >= l.gx * CELL - 1 && p.x <= (l.gx + l.w) * CELL + 1 && p.y >= l.gy * CELL - 1 && p.y <= (l.gy + l.h) * CELL + 1;

/** One slot's pieces by its kind. */
function piecesOf(v: SiteView, l: LotBox, p: PartSlot, i: number): Piece[] {
  const id = `${v.lot}:${i}`;
  switch (p.kind) {
    case 'fence': return [fencePanel(id, p)];
    case 'gate': return gate(id, p);
    case 'cabin': return cabin(id, v, l, p);
    case 'stockpile': case 'stack': return [];
    case 'frame': return frame(id, v, l, p);
    case 'scaffold': return scaffold(id, v, l, p);
    case 'crane': return crane(id, v, l, p);
  }
}

/** A hoarding panel a cell long: a front strip east-west, its top edge north-south. */
function fencePanel(id: string, p: PartSlot): Piece {
  if (Math.abs(Math.sin(p.a)) < 0.5) return { id, part: 'hoarding', x: p.at.x, y: p.at.y, w: CELL };
  return { id, part: 'hoarding-ns', x: p.at.x, y: p.at.y + CELL / 2, w: nsWidth() };
}

/** Plan px wide a north-south panel is drawn so it spans its cell's depth on screen and stands as tall as the hoarding. */
const nsWidth = (): number => {
  const tall = CELL * TILT + partHeight('hoarding', CELL);
  return tall * PART_W_NS;
};
/** Width over height of the north-south panel picture. */
const PART_W_NS = 11 / 93;

/** The gate in the front's gap: the gate leaves east-west, two posts north-south (the gap seen edge on). */
function gate(id: string, p: PartSlot): Piece[] {
  if (Math.abs(Math.sin(p.a)) < 0.5) return [{ id, part: 'gate', x: p.at.x, y: p.at.y, w: CELL }];
  const half = CELL / 2;
  return [{ id: `${id}.a`, part: 'post', x: p.at.x, y: p.at.y - half, w: 3 }, { id: `${id}.b`, part: 'post', x: p.at.x, y: p.at.y + half, w: 3 }];
}

/** The office just inside the hoarding by the walk gate (two stacked on a crane site), the toilet and tank beside it. */
function cabin(id: string, v: SiteView, l: LotBox, p: PartSlot): Piece[] {
  const big = !!v.yard?.crane;
  const w = big ? PART_W.cabin2 : PART_W.cabin;
  const f = frontOf(l);
  const u = Math.min(f.len - w / 2 - 3, Math.max(w / 2 + 3, along(f, p.at)));
  const at = onFront(f, u, -CELL * 0.3);
  const side = (k: number): Pt => ({ x: at.x + f.u.x * k, y: at.y + f.u.y * k });
  const loo = side(w / 2 + 5), tank = side(w / 2 + 12);
  return [
    { id, part: big ? 'cabin2' : 'cabin', x: at.x, y: at.y, w },
    { id: `${id}t`, part: 'toilet', x: loo.x, y: loo.y, w: PART_W.toilet },
    { id: `${id}w`, part: 'tank', x: tank.x, y: tank.y, w: PART_W.tank },
  ];
}

/** A stockpile's size step by its fill (0 = none): small, medium, large. */
export const pileSize = (fill: number): 0 | 1 | 2 | 3 => (fill <= 0.02 ? 0 : fill < 0.34 ? 1 : fill < 0.67 ? 2 : 3);

/** Plan px wide a pile is drawn: its size step's width, growing evenly within the step (it never shrinks as stock grows). */
export function pileWidth(fill: number): number {
  const k = pileSize(fill);
  if (k === 0) return 0;
  const within = Math.min(1, Math.max(0, fill * 3 - (k - 1)));
  return (PART_W.stockpile[k - 1] ?? PART_W.stockpile[0]) * (0.85 + 0.15 * within);
}

const STACK_PART: Partial<Record<NonNullable<PartSlot['material']>, PartName>> = { steel: 'steel', blocks: 'blocks', cement: 'cement', cabins: 'cabin' };
/** Items of a stack by its fill: one to four side by side along the yard. */
export const stackCount = (fill: number): number => (fill <= 0.02 ? 0 : Math.min(4, Math.ceil(fill * 4)));

/** A lot's front as a frame (as yard.ts lays it): its start, the way along it, the way out to the street, its length. */
interface Front { readonly o: Pt; readonly u: Pt; readonly n: Pt; readonly len: number }
function frontOf(l: LotBox): Front {
  const x0 = l.gx * CELL, y0 = l.gy * CELL, x1 = (l.gx + l.w) * CELL, y1 = (l.gy + l.h) * CELL;
  const f = l.face ?? 's';
  if (f === 's') return { o: { x: x0, y: y1 }, u: { x: 1, y: 0 }, n: { x: 0, y: 1 }, len: x1 - x0 };
  if (f === 'n') return { o: { x: x0, y: y0 }, u: { x: 1, y: 0 }, n: { x: 0, y: -1 }, len: x1 - x0 };
  if (f === 'e') return { o: { x: x1, y: y0 }, u: { x: 0, y: 1 }, n: { x: 1, y: 0 }, len: y1 - y0 };
  return { o: { x: x0, y: y0 }, u: { x: 0, y: 1 }, n: { x: -1, y: 0 }, len: y1 - y0 };
}
/** How far along the front a point lies. */
const along = (f: Front, p: Pt): number => (p.x - f.o.x) * f.u.x + (p.y - f.o.y) * f.u.y;
/** A point `u` along the front and `v` out from it. */
const onFront = (f: Front, u: number, v: number): Pt => ({ x: f.o.x + f.u.x * u + f.n.x * v, y: f.o.y + f.u.y * u + f.n.y * v });

/** Plan px out from the front of the yard's two rows: stacks by the hoarding, heaps nearer the bay (lorries stand at 24). */
const STACK_ROW = 5, PILE_ROW = 13;
/** Plan px wide one item of each stack. */
const STACK_W: Readonly<Record<string, number>> = { steel: PART_W.steel / 2, blocks: PART_W.blocks, cement: PART_W.cement, cabin: PART_W.cabin * 0.6 };

/** The yard's materials in two rows past the gate: heaps sized by stock, then stacks whose items follow stock (fewer on a short front). */
function yardRow(v: SiteView, l: LotBox): Piece[] {
  const f = frontOf(l);
  const gate = v.slots.find((s) => s.kind === 'gate');
  const from = (gate ? along(f, gate.at) : f.len * 0.3) + CELL * 0.5, room = Math.max(CELL * 0.5, f.len - from - 2);
  const items = v.slots.map((s, i) => ({ s, i })).filter((x) => x.s.kind === 'stockpile' || x.s.kind === 'stack');
  const piles = items.filter((x) => x.s.kind === 'stockpile' && pileSize(x.s.fill ?? 0) > 0);
  const stacks = items.filter((x) => x.s.kind === 'stack').map((x) => ({ ...x, part: (x.s.material && STACK_PART[x.s.material]) ?? 'blocks' as PartName }));
  return [...pileRow(v.lot, f, piles, from, room), ...stackRow(v.lot, f, stacks, from, room)];
}

/** Heaps side by side along the pile row (overlapping a little when the front is short). */
function pileRow(lot: number, f: Front, piles: readonly { s: PartSlot; i: number }[], from: number, room: number): Piece[] {
  const ws = piles.map((x) => pileWidth(x.s.fill ?? 0));
  const k = Math.min(1, room / Math.max(1, ws.reduce((a, b) => a + b, 0)));
  let u = from;
  return piles.map((x, j): Piece => {
    const w = ws[j]!, at = onFront(f, u + (w * k) / 2, PILE_ROW);
    u += w * k;
    return { id: `${lot}:${x.i}`, part: `${x.s.material === 'asphalt' ? 'gravel' : 'sand'}-${pileSize(x.s.fill ?? 0)}` as PartName, x: at.x, y: at.y, w };
  });
}

/** Stack items along the stack row: as many as stock fills, each material cut back (to one) until they fit; none past the front's end. */
function stackRow(lot: number, f: Front, stacks: readonly { s: PartSlot; i: number; part: PartName }[], from: number, room: number): Piece[] {
  const counts = stacks.map((x) => stackCount(x.s.fill ?? 0));
  const width = (): number => stacks.reduce((n, x, j) => n + counts[j]! * ((STACK_W[x.part] ?? PART_W.blocks) + STACK_GAP), 0);
  while (width() > room && counts.some((n) => n > 1)) { const j = counts.indexOf(Math.max(...counts)); counts[j]! -= 1; }
  const out: Piece[] = [];
  let u = from;
  stacks.forEach((x, j) => {
    const w = STACK_W[x.part] ?? PART_W.blocks;
    for (let k = 0; k < counts[j]! && u + w <= from + room; k++, u += w + STACK_GAP) {
      const at = onFront(f, u + w / 2, STACK_ROW);
      out.push({ id: `${lot}:${x.i}.${k}`, part: x.part, x: at.x, y: at.y, w });
    }
  });
  return out;
}

/** Screen px one storey rises: the bay's own storey, less on tall buildings so the frame tops out near the finished height. */
export const storeyRise = (floors: number): number => Math.min(partHeight('bay', CELL) * BAY_STOREY, FRAME_TOP / Math.max(1, floors));

/** A frame cell: a bay per floor standing; on the floor going up its rebar and formwork; foundations' cages at ground. */
function frame(id: string, v: SiteView, l: LotBox, p: PartSlot): Piece[] {
  const built = p.built ?? 0, floors = p.floors ?? 1;
  const foot = { x: p.at.x, y: p.at.y + CELL / 2 };
  const z = (k: number): number => (k * storeyRise(floors)) / RISE;
  const out: Piece[] = Array.from({ length: built }, (_, k): Piece => ({ id: `${id}.${k}`, part: 'bay', x: foot.x, y: foot.y, w: CELL, z: z(k), sort: foot.y + k * 0.01 }));
  const working = v.stage === 'foundations' || (v.stage === 'frame' && built < floors);
  if (!working) return out;
  // The floor going up fills cell by cell as it is poured (front row first, west to east).
  if (poured(l, p)) return [...out, { id: `${id}.${built}`, part: 'bay', x: foot.x, y: foot.y, w: CELL, z: z(built), sort: foot.y + built * 0.01 }];
  // The rest of it: alternate cells show a rebar cage or formwork on the slab below (the pour fills them).
  const cell = Math.round(p.at.x / CELL) + Math.round(p.at.y / CELL);
  const part: PartName = cell % 2 === 0 ? 'rebar' : 'formwork';
  const w = part === 'rebar' ? PART_W.rebar : PART_W.formwork;
  out.push({ id: `${id}.w`, part, x: foot.x, y: foot.y - CELL * 0.3, w, z: z(built), sort: foot.y + built * 0.01 });
  return out;
}

/** Is this frame cell's share of the floor going up poured already (cells in order from the lot's corner)? */
function poured(l: LotBox, p: PartSlot): boolean {
  const gx = Math.floor(p.at.x / CELL) - l.gx, gy = Math.floor(p.at.y / CELL) - l.gy;
  const rank = (l.h - 1 - gy) * l.w + gx;
  return rank < Math.floor((p.filled ?? 0) * l.w * l.h);
}

/** The frame's floors from the slots (all frame cells share them). */
const floorsOf = (v: SiteView): { built: number; floors: number } => {
  const f = v.slots.find((s) => s.kind === 'frame');
  return { built: f?.built ?? 0, floors: f?.floors ?? 1 };
};

/** Scaffold sections along the front of the frame, stacked as high as the floors, while the envelope goes up. */
function scaffold(id: string, v: SiteView, l: LotBox, p: PartSlot): Piece[] {
  if (!p.shown) return [];
  const { floors } = floorsOf(v);
  const high = floors * storeyRise(floors);
  const step = partHeight('scaffold', PART_W.scaffold) * 0.8;
  const tiers = Math.max(1, Math.ceil(high / step));
  const y = (l.gy + l.h) * CELL + 1;
  const out: Piece[] = [];
  for (let gx = l.gx; gx < l.gx + l.w; gx++) {
    for (let k = 0; k < tiers; k++) out.push({ id: `${id}.${gx}.${k}`, part: 'scaffold', x: (gx + 0.5) * CELL, y, w: PART_W.scaffold, z: ((high / tiers) * k) / RISE, sort: y + k * 0.01 });
  }
  return out;
}

/** Screen px the crane must stand: above the frame's top with room for the hook. */
const craneTall = (v: SiteView): number => {
  const { floors } = floorsOf(v);
  return Math.max(partHeight('crane-mast', PART_W.mast), floors * storeyRise(floors) + 40);
};

/** The tower crane: the mast (taller sites get lattice sections between its base and its top), the jib in plan at its seat
 * turned to `jib`, the hook under the trolley. The jib and hook sort in front of the whole site (they are high above it). */
function crane(id: string, v: SiteView, l: LotBox, p: PartSlot): Piece[] {
  const top = partHeight('crane-mast', PART_W.mast);
  const section = top * (MAST_LATTICE[1] - MAST_LATTICE[0]);
  const m = Math.ceil(Math.max(0, craneTall(v) - top) / section);
  const front = (l.gy + l.h) * CELL + CELL;
  const out = mast(id, p.at, top, section, m);
  const seat = (m * section + top * MAST_SEAT) / RISE;
  out.push({ id: `${id}.j`, part: 'crane-jib', x: p.at.x, y: p.at.y, w: PART_W.jib, z: seat, plan: 'high', rot: p.jib ?? 0, sort: front });
  out.push(hook(`${id}.h`, p.at, p.jib ?? 0, seat, front));
  return out;
}

/** The mast's pieces from the ground up: one picture, or its base, `m` lattice sections and its top (cropped, never stretched). */
function mast(id: string, at: Pt, top: number, section: number, m: number): Piece[] {
  const base = { part: 'crane-mast' as const, x: at.x, y: at.y, w: PART_W.mast, sort: at.y };
  if (m === 0) return [{ id: `${id}.m`, ...base }];
  const [a, b] = MAST_LATTICE;
  return [
    { id: `${id}.m0`, ...base, crop: [a, 1] },
    ...Array.from({ length: m }, (_, k): Piece => ({ id: `${id}.m${k + 1}`, ...base, z: ((k + 1) * section) / RISE, crop: [a, b] })),
    { id: `${id}.mt`, ...base, z: (m * section) / RISE, crop: [0, a] },
  ];
}

/** Share of the jib's arm (past its pivot) where the trolley stands when idle. */
export const HOOK_REACH = 0.55;
/** Plan px out from the mast the hook hangs when idle. */
export const hookReach = (): number => PART_W.jib * (1 - JIB_PIVOT) * HOOK_REACH;

/** The hook block hanging from the trolley, half way down. */
function hook(id: string, at: Pt, a: number, seat: number, sort: number): Piece {
  const r = hookReach();
  return { id, part: 'crane-hook', x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r, w: PART_W.hook, z: seat * 0.55, sort, hang: seat, pivot: at, reach: r };
}

/** Plan px wide a decal is laid, and its step along a row (they overlap so their soft edges blend). */
const DECAL_W = CELL * 2.2;
const DECAL_STEP = CELL * 1.6;

/** Soft ground: a compacted yard along the front where the lorries stand; dug dirt over a new lot once work begins. */
function decals(v: SiteView, l: LotBox, inside: boolean): Piece[] {
  const out: Piece[] = [];
  const g = v.yard?.ground;
  if (g) out.push(...lay(`${v.lot}:y`, 'yard', g, g.w >= g.h ? 0 : Math.PI / 2));
  if (inside && v.stage !== 'fenced') out.push(...lay(`${v.lot}:d`, 'dirt', l, 0));
  return out;
}

/** Decals over a block of cells, rows along its long side, each fully inside the block's cells (soft edges fade out). */
function lay(id: string, part: PartName, b: { gx: number; gy: number; w: number; h: number }, rot: number): Piece[] {
  const along = Math.max(b.w, b.h) * CELL, across = Math.min(b.w, b.h) * CELL;
  const w = Math.min(DECAL_W, along);
  const n = Math.max(1, Math.round((along - w) / DECAL_STEP) + 1);
  const rows = Math.max(1, Math.round(across / CELL));
  const out: Piece[] = [];
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? along / 2 : w / 2 + ((along - w) * k) / (n - 1);
      const c = (j + 0.5) * (across / rows);
      const x = b.gx * CELL + (rot === 0 ? u : c), y = b.gy * CELL + (rot === 0 ? c : u);
      out.push({ id: `${id}.${j}.${k}`, part, x, y, w, plan: 'ground', rot });
    }
  }
  return out;
}
