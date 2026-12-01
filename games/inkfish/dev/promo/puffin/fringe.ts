import type { Pt } from '../../../src/art/pen';
import { inkLine, seeded } from '../pelican/art/ink';
import { path, softLine } from '../seal/art/paint';
import { drawEel, drawRockling, type FishEnd, spineOf } from './art/fish';
import { type HeadHooks, onLower, tomiumY } from './art/head';

/**
 * The catch in the bill: 62 fish, 61 sand eels and one rockling, each held
 * crosswise between the mandibles (the part in the gape shows end-on): on our
 * side a row of heads pokes out of the gape and lies over the lower mandible,
 * the long tail ends hang out of the far side, from behind the bill; the
 * rockling hangs its long head end on our side. The first ten are the
 * usual neat load; the rest crowd in, hang every way and spill forward past
 * the tip. All in the head frame (./art/head.ts).
 */

export interface FringeFish {
  readonly kind: 'eel' | 'rockling';
  /** Where along the bill it is clamped (head-frame x). */
  readonly ax: number;
  /** Only the diagram's cutaway uses it: which fish hang under its cut bill. */
  readonly layer: 'near' | 'far';
  /** Hang angle in the world (0 = straight down, + = forward), before sway. */
  readonly angle: number;
  readonly curl: number;
  readonly len: number;
  readonly width: number;
  readonly end: FishEnd;
  readonly back: 1 | -1;
  readonly phase: number;
}

export const RECORD = 62;
export const USUAL = 10;
/** The rockling's place in the list (one of the record's extra 52). */
export const ROCKLING_INDEX = 33;

export const FRINGE: readonly FringeFish[] = (() => {
  const r = seeded(62);
  const list: FringeFish[] = [];
  for (let i = 0; i < USUAL; i++) {
    const u = i / (USUAL - 1);
    list.push({
      kind: 'eel', ax: 5 + u * 30, layer: i % 2 ? 'far' : 'near', angle: -0.3 + u * 0.5 + (r() - 0.5) * 0.3, curl: (r() - 0.5) * 0.9,
      len: 70 + r() * 40, width: 10, end: i % 3 === 1 ? 'tail' : 'head', back: r() < 0.5 ? 1 : -1, phase: r() * 6.28,
    });
  }
  for (let i = USUAL; i < RECORD; i++) {
    if (i === ROCKLING_INDEX) {
      list.push({ kind: 'rockling', ax: 22, layer: 'near', angle: 0.05, curl: -0.25, len: 92, width: 19, end: 'head', back: 1, phase: 1.3 });
      continue;
    }
    const spill = i % 8 === 0;
    const ax = spill ? 30 + r() * 8 : 3 + r() * 32;
    const base = -0.45 + (ax / 36) * 0.6;
    list.push({
      kind: 'eel', ax, layer: r() < 0.55 ? 'near' : 'far', angle: spill ? 0.45 + r() * 0.2 : base + (r() - 0.5) * 0.45, curl: spill ? -0.7 - r() * 0.4 : (r() - 0.5) * 0.7,
      len: spill ? 62 + r() * 20 : 64 + r() * 48, width: 9 + r() * 1.6, end: r() < 0.68 ? 'head' : 'tail', back: r() < 0.5 ? 1 : -1, phase: r() * 6.28,
    });
  }
  return list;
})();

export interface FringeState {
  /** How many fish are in (a fraction pops the next one in). */
  readonly count: number;
  /** The head frame's turn in the world (radians), so the fish hang down whatever the head does. */
  readonly turn: number;
  readonly gape: number;
  /** Sway clock (s). */
  readonly t: number;
  /** Extra hang in the world for all (under water the fish stream back). */
  readonly drag: number;
  /** A glint running down the eels (0..1), 0 none. */
  readonly shine: number;
  /** Only the first `limit` of the list (the dive's own small load). */
  readonly limit?: number;
}

const pop = (u: number): number => (u >= 1 ? 1 : u <= 0 ? 0 : Math.min(1.12, u * 1.6) - Math.max(0, u - 0.7) * 0.4);

const swayOf = (f: FringeFish, s: FringeState): number => 0.05 * Math.sin(s.t * 2.3 + f.phase) + 0.03 * Math.sin(s.t * 3.7 + f.phase * 2);
/** The near half's hang in the world (0 = straight down, + = forward). */
const hangOf = (f: FringeFish, s: FringeState): number => f.angle * (1 - 0.6 * Math.min(1, Math.abs(s.drag))) + s.drag + swayOf(f, s);
/** Seen side-on the crosswise fish straddle the bill: near halves splay a little forward, far halves back. */
const SPLAY = 0.06;
/**
 * The near halves fan a little from the gape (the ones clamped nearer the base
 * hang back, the ones nearer the tip forward), narrow enough that the lower
 * mandible still shows at both ends of the row.
 */
const nearHang = (f: FringeFish, s: FringeState): number => {
  const still = 1 - Math.min(1, Math.abs(s.drag));
  const fan = ((gripX(f) - 26) / 10) * 0.25 + SPLAY + f.angle * 0.25;
  return hangOf(f, s) * (1 - still) + (fan + swayOf(f, s)) * still;
};
const shineOf = (s: FringeState, i: number): number => (s.shine > 0 ? s.shine * 1.3 - (i % 5) * 0.06 : 0);
const countOf = (s: FringeState): number => Math.min(FRINGE.length, s.limit ?? FRINGE.length);

/**
 * Where along the gape the crosswise fish is clamped: the row sits in the
 * middle of the bill, so the lower mandible shows at both ends of it (the
 * plate at the base, the red tip in front) and the fish read as gripped
 * between the two mandibles.
 */
const gripX = (f: FringeFish): number => (f.kind === 'rockling' ? 31 : 16 + (Math.min(36, f.ax) - 3) * 0.6);
/** Where a fish's near half leaves the bill: tucked just under the upper mandible's cutting edge. */
const nearGrip = (f: FringeFish): Pt => ({ x: gripX(f), y: tomiumY(gripX(f)) - 1.5 });

/**
 * One fish's middle, clamped in the gape: seen side-on it crosses the bill
 * (into the picture), so between the mandibles it shows end-on, a silver
 * section with a dark back; the mandibles, drawn over it, leave only the gap.
 */
function drawMiddle(ctx: CanvasRenderingContext2D, f: FringeFish, i: number, s: FringeState, boil: number): void {
  const grow = pop(s.count - i);
  if (grow <= 0.2) return;
  const x = gripX(f);
  const top = tomiumY(x);
  const low = onLower({ x, y: top + 1 }, s.gape);
  const c = { x, y: (top + low.y) / 2 };
  const rx = f.width * 0.42;
  const ry = Math.max(3.5, (low.y - top) * 0.5 + 3);
  const o = Array.from({ length: 17 }, (_, k) => ({ x: c.x + Math.cos((k / 16) * Math.PI * 2) * rx, y: c.y + Math.sin((k / 16) * Math.PI * 2) * ry }));
  const g = ctx.createLinearGradient(c.x - rx, c.y, c.x + rx, c.y);
  const brown = f.kind === 'rockling';
  g.addColorStop(0, brown ? '#5a3a24' : '#2f5d6a');
  g.addColorStop(0.45, brown ? '#a87650' : '#c7d3da');
  g.addColorStop(1, brown ? '#e6c79c' : '#f1f6f8');
  ctx.save();
  ctx.fillStyle = g;
  path(ctx, o);
  ctx.fill();
  ctx.restore();
  inkLine(ctx, o, 0.8, 0.6, boil, true);
}

/**
 * Puffins don't clamp every fish at its middle: most are gripped nearer one
 * end, so on our side only a short head (or tail) pokes out of the gape and
 * lies forward over the lower mandible, while the long rest hangs out of the
 * far side, from behind the lower mandible. The rockling hangs long on ours.
 */
const isStub = (f: FringeFish): boolean => f.kind === 'eel';
const STUB = 17;
/** The heads come out on our side, the tails on the far side (the long-held eels keep their own mix). */
const nearEnd = (f: FringeFish): FishEnd => (isStub(f) ? 'head' : f.end);

/** One fish's near half, draped from the gape down over the lower mandible, with the shadow it casts on the bill. */
function drawNearHalf(ctx: CanvasRenderingContext2D, f: FringeFish, i: number, s: FringeState, boil: number): void {
  const grow = pop(s.count - i);
  if (grow <= 0) return;
  const stub = isStub(f);
  const len = stub ? (STUB + (i % 2) * 3) * Math.min(1, grow) : f.len * grow;
  const still = 1 - Math.min(1, Math.abs(s.drag));
  // The short ends lie in a neat row, all leaning the same way over the lower mandible.
  const stubHang = hangOf(f, s) * (1 - still) + (0.45 + ((gripX(f) - 26) / 10) * 0.12 + ((i % 3) - 1) * 0.05 + swayOf(f, s) * 0.5) * still;
  const spine = spineOf(nearGrip(f), (stub ? stubHang : nearHang(f, s)) + s.turn, stub ? f.curl * 0.2 : f.curl, len);
  const width = f.kind === 'rockling' ? f.width * Math.min(1, 0.4 + grow) : f.width * 0.88 * Math.min(1, 0.5 + grow * 0.5);
  softLine(ctx, spine.slice(0, 9).map((p) => ({ x: p.x + 2.4, y: p.y + 1.6 })), width * 0.9, '#2a0e06', 0.22, 3);
  if (f.kind === 'rockling') drawRockling(ctx, spine, width, f.back, boil);
  else drawEel(ctx, spine, width, nearEnd(f), { back: f.back, shade: 0, shine: shineOf(s, i) }, boil);
  // The body rolling over the lower mandible's edge, towards us: a lit hump across its top.
  const a = spine[1]!;
  const b = spine[2]!;
  const dl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const n = { x: -(b.y - a.y) / dl, y: (b.x - a.x) / dl };
  const d = { x: (b.x - a.x) / dl, y: (b.y - a.y) / dl };
  const hw = width * 0.46;
  const hump = Array.from({ length: 7 }, (_, k) => {
    const v = k / 6 - 0.5;
    const lift = (1 - 4 * v * v) * width * 0.32;
    return { x: a.x + n.x * v * 2 * hw - d.x * lift, y: a.y + n.y * v * 2 * hw - d.y * lift };
  });
  softLine(ctx, hump.map((p) => ({ x: p.x + d.x * 1.6, y: p.y + d.y * 1.6 })), 2.2, f.kind === 'rockling' ? '#e8c9a0' : '#ffffff', 0.7, 2);
  inkLine(ctx, hump, 0.9, 0.6, boil);
}

/**
 * One fish's far half, out of the far side of the bill: the other end of the
 * same fish (a head on our side means a tail over there), hanging a little
 * further back, seen below the lower mandible and between the near halves,
 * in the head's shadow.
 */
function drawFarHalf(ctx: CanvasRenderingContext2D, f: FringeFish, i: number, s: FringeState, boil: number): void {
  if (f.kind === 'rockling') return;
  const grow = pop(s.count - i);
  if (grow <= 0) return;
  const still = 1 - Math.min(1, Math.abs(s.drag));
  const anchor = { x: gripX(f) - 1.5, y: tomiumY(gripX(f)) + 1 };
  const stub = isStub(f);
  const spine = spineOf(anchor, hangOf(f, s) * 0.7 - (SPLAY + 0.12) * still - 0.06 + s.turn, -f.curl * 0.7, f.len * (stub ? 1.05 : 0.6) * grow);
  const end: FishEnd = nearEnd(f) === 'head' ? 'tail' : 'head';
  drawEel(ctx, spine, f.width * Math.min(1, 0.5 + grow * 0.5) * 0.95, end, { back: f.back === 1 ? -1 : 1, shade: stub ? 0.35 : 0.75 }, boil);
}

/** The far halves (behind the head). */
export function drawFringeFar(ctx: CanvasRenderingContext2D, s: FringeState, boil: number): void {
  const n = countOf(s);
  for (let i = 0; i < n; i++) drawFarHalf(ctx, FRINGE[i]!, i, s, boil);
}

/** The middles, in the gape between the mandibles. */
export function drawFringeMiddles(ctx: CanvasRenderingContext2D, s: FringeState, boil: number): void {
  const n = countOf(s);
  for (let i = 0; i < n; i++) drawMiddle(ctx, FRINGE[i]!, i, s, boil);
}

/** The near halves, draped over the lower mandible: the rockling's long half first, the eels' short ends over its top. */
export function drawFringeDraped(ctx: CanvasRenderingContext2D, s: FringeState, boil: number): void {
  const n = countOf(s);
  if (ROCKLING_INDEX < n) drawNearHalf(ctx, FRINGE[ROCKLING_INDEX]!, ROCKLING_INDEX, s, boil);
  for (let i = 0; i < n; i++) if (FRINGE[i]!.kind === 'eel') drawNearHalf(ctx, FRINGE[i]!, i, s, boil);
}

/** The head hooks that put the whole catch crosswise in the bill (./art/head.ts). */
export function fringeHooks(s: FringeState, boil: number): HeadHooks {
  return {
    far: (c) => drawFringeFar(c, s, boil),
    inMouth: (c) => drawFringeMiddles(c, s, boil),
    draped: (c) => drawFringeDraped(c, s, boil),
  };
}

/**
 * The diagram's cutaway (./diagram.ts): the near-layer fish hanging from under
 * the shut bill, their middles inside the mouth where the cut shows them end-on.
 */
function drawHanging(ctx: CanvasRenderingContext2D, f: FringeFish, i: number, s: FringeState, boil: number): void {
  const grow = pop(s.count - i);
  if (grow <= 0) return;
  const upper = { x: f.ax, y: tomiumY(f.ax) };
  const lower = onLower({ x: f.ax, y: tomiumY(f.ax) + 1 }, s.gape);
  const anchor = { x: (upper.x + lower.x) / 2, y: (upper.y + lower.y) / 2 + 4 };
  const spine = spineOf(anchor, hangOf(f, s) + s.turn, f.curl, f.len * grow);
  if (f.kind === 'rockling') drawRockling(ctx, spine, f.width * Math.min(1, 0.4 + grow), f.back, boil);
  else drawEel(ctx, spine, f.width * Math.min(1, 0.5 + grow * 0.5), f.end, { back: f.back, shade: 0, shine: shineOf(s, i) }, boil);
}

/** The diagram's fringe: the near-layer fish hanging under the bill, the rockling on top. */
export function drawFringeCutaway(ctx: CanvasRenderingContext2D, s: FringeState, boil: number): void {
  const n = countOf(s);
  for (let i = 0; i < n; i++) if (FRINGE[i]!.layer === 'near' && FRINGE[i]!.kind === 'eel') drawHanging(ctx, FRINGE[i]!, i, s, boil);
  if (ROCKLING_INDEX < n) drawHanging(ctx, FRINGE[ROCKLING_INDEX]!, ROCKLING_INDEX, s, boil);
}

/** Where the rockling's middle hangs (head frame), for the highlight ring. */
export function rocklingMiddle(s: FringeState): { x: number; y: number } {
  const f = FRINGE[ROCKLING_INDEX]!;
  const spine = spineOf(nearGrip(f), nearHang(f, s) + s.turn, f.curl, f.len);
  return spine[Math.round(spine.length * 0.55)]!;
}
