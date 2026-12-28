import { distanceField, type Rock } from './distance';
import type { Block, Current, EelHole, Point, Root, Secret, Spring, Terrain, Tunnel } from './types';

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Height of a line drawn left to right, eased between its points. */
function lineAt(line: readonly Point[], x: number): number {
  let i = 1;
  while (i < line.length - 1 && x > line[i]![0]) i++;
  const [ax, ay] = line[i - 1]!;
  const [bx, by] = line[i]!;
  const k = clamp((x - ax) / (bx - ax), 0, 1);
  return ay + (by - ay) * k * k * (3 - 2 * k);
}

/** A number that is the same everywhere, or one that changes from left to right. */
const along = (v: number | readonly Point[], x: number): number => (typeof v === 'number' ? v : lineAt(v, x));

function toPath(path: readonly Point[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]!;
    const dx = path[i]![0] - ax;
    const dy = path[i]![1] - ay;
    const l = dx * dx + dy * dy;
    const k = l ? clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k));
  }
  return best;
}

/** Distance to a root, which gets thinner along its way. */
function toRoot({ path, r, tip = r }: Root, x: number, y: number): number {
  const parts = path.length - 1;
  let best = Infinity;
  for (let i = 0; i < parts; i++) {
    const [ax, ay] = path[i]!;
    const dx = path[i + 1]![0] - ax;
    const dy = path[i + 1]![1] - ay;
    const k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k) - (r + ((tip - r) * (i + k)) / parts));
  }
  return best;
}

/** Distance to a block of stone: below 0 is inside. */
export function toBlock([left, bottom, right, top]: Block, x: number, y: number): number {
  const dx = Math.max(left - x, x - right);
  const dy = Math.max(bottom - y, y - top);
  return Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy));
}

/** The middle of a secret's rooms, and how far they reach from there. */
function spanOf({ halls = [], caves = [] }: Secret): { readonly x: number; readonly y: number; readonly reach: number } {
  const boxes = [...halls, ...caves.flatMap((c) => c.path.map(([x, y]): Block => [x - c.r, y - c.r, x + c.r, y + c.r]))];
  const [left, bottom] = [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1]))];
  const [right, top] = [Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
  return { x: (left + right) / 2, y: (bottom + top) / 2, reach: Math.max(right - left, top - bottom) / 2 + 1 };
}

/** How softly caves run into each other. A hard join leaves a dip in the distance that feels like a wall in open water. */
const JOIN = 1.4;
/** Halls keep their corners. */
const HALL_JOIN = 0.5;
/** The larger of two values, rounded where they are nearly equal. */
const blend = (a: number, b: number, soft: number): number => {
  const k = soft ? Math.max(0, soft - Math.abs(a - b)) / soft : 0;
  return Math.max(a, b) + k * k * soft * 0.25;
};

const rough = (x: number, y: number): number =>
  0.3 * Math.sin(x * 0.9 + Math.sin(y * 0.7) * 1.4) * Math.cos(y * 0.8 + x * 0.23) + 0.14 * Math.sin(x * 2.3 - y * 1.9);

/** Where an eel comes out of the rock, and the way it strikes, as a direction of length 1. */
export interface Hole {
  readonly x: number;
  readonly y: number;
  readonly ux: number;
  readonly uy: number;
  readonly eel: EelHole;
}
const HOLE = { r: 0.95, deep: 2.6 };
const OLD_HOLE = { r: 1.6, deep: 4 };
/** How far behind its spot the rock may begin. */
const HOLE_SEARCH = 14;

/** How uneven the edge of a dug hole is. */
const RAGGED = 0.45;
/** Rock this near the edge of the world cannot be dug away. */
const EDGE = 1.6;

export interface Field {
  /** One for each eel of the level, in the same order. */
  readonly holes: readonly Hole[];
  /** Distance to rock: above 0 is water, below 0 is inside rock. */
  solid(x: number, y: number): number;
  /** Something breaks a hole of this radius through the rock. False when there was no rock. The edge of the world stays shut. */
  dig(x: number, y: number, r: number): boolean;
  /** Opens the rooms of secret number `i`. False when they were open. Returns where the rock went. */
  open(i: number): { readonly x: number; readonly y: number; readonly reach: number } | undefined;
  /** The secret whose rooms hold this point, or -1. */
  secretAt(x: number, y: number): number;
  /** The rock before any cave is cut: the wall behind the caves, and how much daylight gets in. */
  uncut(x: number, y: number): number;
  /** Under the seabed or over the roof: in a side cave, out of the open water. */
  buried(x: number, y: number): boolean;
  /** Height of the seabed line, whatever stands on it. */
  bed(x: number): number;
  /** 0 to 1. Fades with depth, and quickly inside caves. */
  daylight(x: number, y: number): number;
}

/** The outline as a formula: right about what is rock, but it reports too little room where shapes meet. */
export const outlineOf = (t: Terrain): Pick<Field, 'uncut'> & { outline(x: number, y: number): number } => fieldOn(t, true, (at) => ({ at, carve: () => false }));

/** With `opened`, every secret is open from the start. */
export function makeField(t: Terrain, opened = false): Field {
  const { left, right, bottom, top } = t.world;
  return fieldOn(t, opened, (outline) => distanceField(outline, { left: left - 1, right: right + 1, bottom: bottom - 1, top: Math.max(top, t.sky ?? top) + 1 }));
}
/** A field over rock that somebody else measures, a piece at a time. */
export const fieldOver = (t: Terrain, at: (outline: (x: number, y: number) => number) => (x: number, y: number) => number): Field => fieldOn(t, false, (outline) => ({ at: at(outline), carve: () => false }));

type Outline = (x: number, y: number) => number;
function fieldOn(t: Terrain, opened: boolean, measure: (outline: Outline) => Pick<Rock, 'at' | 'carve'>): Field & { outline: Outline } {
  const { left, right, bottom } = t.world;
  const edge = (line: readonly Point[], x: number, y: number): number =>
    (y - lineAt(line, x)) / Math.hypot(1, lineAt(line, x + 0.5) - lineAt(line, x - 0.5));
  const bumps = (x: number): number => along(t.rough ?? 1, x);
  const uncut = (x: number, y: number): number => {
    let d = edge(t.ground, x, y);
    if (t.roof) d = Math.min(d, -edge(t.roof, x, y));
    for (const [mx, my, w, h] of t.masses) d = Math.min(d, (Math.hypot((x - mx) / w, (y - my) / h) - 1) * Math.min(w, h));
    for (const root of t.roots ?? []) d = Math.min(d, toRoot(root, x, y));
    for (const b of t.blocks ?? []) d = Math.min(d, toBlock(b, x, y));
    return Math.min(d, x - left - 2, right - 2 - x) + rough(x, y) * bumps(x);
  };
  const cut = (d: number, tunnel: Tunnel, x: number, y: number, noise: number, soft: number): number =>
    blend(d, tunnel.r - toPath(tunnel.path, x, y) + noise, soft);
  /** The water in the rooms of a secret, once they are open. */
  const room = (s: Secret, x: number, y: number): number => {
    const noise = rough(x * 1.3, y * 1.3) * 0.45 * bumps(x);
    let d = -Infinity;
    for (const c of s.caves ?? []) d = cut(d, c, x, y, noise, 0);
    for (const b of s.halls ?? []) d = Math.max(d, noise - toBlock(b, x, y));
    return d;
  };
  const carved = (x: number, y: number): number => {
    let d = uncut(x, y);
    const noise = rough(x * 1.3, y * 1.3) * 0.45 * bumps(x);
    for (const c of t.caves) d = cut(d, c, x, y, noise, JOIN);
    for (const b of t.halls ?? []) d = blend(d, noise - toBlock(b, x, y), HALL_JOIN);
    for (const c of t.cracks ?? []) d = cut(d, c, x, y, 0, 0);
    if (opened) for (const s of t.secrets ?? []) d = Math.max(d, room(s, x, y));
    for (const b of t.pillars ?? []) d = Math.min(d, toBlock(b, x, y) + noise);
    return d;
  };
  const holes = (t.eels ?? []).map((eel): Hole => {
    const [ux, uy] = [Math.cos((eel.toward * Math.PI) / 180), Math.sin((eel.toward * Math.PI) / 180)];
    let back = 0;
    while (back < HOLE_SEARCH && carved(eel.x - ux * back, eel.y - uy * back) > 0) back += 0.1;
    return { x: eel.x - ux * back, y: eel.y - uy * back, ux, uy, eel };
  });
  const outline = (x: number, y: number): number => {
    let d = carved(x, y);
    for (const { x: hx, y: hy, ux, uy, eel } of holes) {
      const { r, deep } = eel.old ? OLD_HOLE : HOLE;
      if (Math.hypot(x - hx, y - hy) < deep + r * 2) d = cut(d, { path: [[hx - ux * deep, hy - uy * deep], [hx + ux * 0.5, hy + uy * 0.5]], r }, x, y, 0, 0);
    }
    return Math.min(d, y - bottom - 1);
  };
  const rock = measure(outline);
  const solid = rock.at;
  // What a bubble spring stands on stays.
  const feet = (t.springs ?? []).map((s) => ({ x: s.x, half: s.half + 1, y: firstRock(solid, s.x, s.y + 4) }));
  const dig = (hx: number, hy: number, r: number): boolean => {
    if (solid(hx, hy) >= r - RAGGED) return false;
    const kept = (x: number, y: number): number => feet.reduce((d, s) => Math.min(d, Math.max(Math.abs(x - s.x) - s.half, y - s.y)), Infinity);
    const hole = (x: number, y: number): number => Math.min(kept(x, y), r - Math.hypot(x - hx, y - hy) + rough(x * 1.3, y * 1.3) * RAGGED, x - left - EDGE, right - EDGE - x, y - bottom - EDGE);
    return rock.carve(hole, hx, hy, r + RAGGED);
  };
  const open: Field['open'] = (i) => {
    const s = t.secrets?.[i];
    if (!s) return undefined;
    const span = spanOf(s);
    return rock.carve((x, y) => room(s, x, y), span.x, span.y, span.reach) ? span : undefined;
  };
  const daylight = (x: number, y: number): number =>
    Math.max(along(t.lit ?? 0, x), clamp(1.05 - (t.surface - y) / 46, 0.1, 1) * Math.exp(Math.min(0, uncut(x, y) + 0.4) / 2.6));
  const secretAt = (x: number, y: number): number => (t.secrets ?? []).findIndex((s) => room(s, x, y) > 0);
  const buried = (x: number, y: number): boolean => y < lineAt(t.ground, x) - 0.5 || (t.roof !== undefined && y > lineAt(t.roof, x) + 0.5);
  return { solid, dig, buried, bed: (x) => lineAt(t.ground, x), open, secretAt, uncut, daylight, holes, outline };
}

/** Drops a point to the first rock below it. */
export const floorBelow = (field: Field, x: number, y: number): number => firstRock(field.solid, x, y);
function firstRock(solid: Field['solid'], x: number, y: number): number {
  let at = y;
  while (solid(x, at) > 0 && at > y - 30) at -= 0.1;
  return at;
}

/** The first rock above a point. */
export function roofAbove(field: Field, x: number, y: number): number {
  let at = y;
  while (field.solid(x, at) > 0 && at < y + 30) at += 0.1;
  return at;
}

export const currentAt = (currents: readonly Current[], x: number, y: number): Current | undefined =>
  currents.find((c) => x > c.x0 && x < c.x1 && Math.abs(y - c.y) < c.half);
export const springAt = (springs: readonly Spring[] | undefined, x: number, y: number): Spring | undefined =>
  springs?.find((s) => Math.abs(x - s.x) < s.half && y > s.y);
