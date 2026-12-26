/** Bumping into a flying animal that is too big to eat. Plain numbers, so a test can check them. */
import type { Body } from './bodies';

interface Vec { readonly x: number; readonly y: number }
/** Along the flight, 0 is the middle of the picture. For a picture of width 1. */
export interface Solid { readonly nose: number; readonly tail: number; readonly r: number }
interface Shape { readonly body: readonly (readonly [along: number, half: number])[]; readonly move: 'beat' | 'ripple' }

/** The body and the roots of the wings stop you. The tips only brush past, and so does a thin tail. */
const ROOTS = { beat: 0.16, ripple: 0.125 };
const THIN = 0.35;
/** `Body` counts from here back to the tail, in thicknesses. */
const BACK = 2.3;

export function solidOf({ body, move }: Shape): Solid {
  const thick = Math.max(...body.map(([, half]) => half));
  const nose = 0.5 - body[0]![0];
  const last = Math.max(...body.filter(([, half]) => half >= thick * THIN).map(([along]) => along));
  const r = ROOTS[move];
  return { nose, tail: Math.min(0.5 - last, nose - r * 2), r };
}

/** The same animal as a body for `apart`. `wide` is the width of its picture in the world. */
export function flierBody(p: Vec, dir: number, tilt: number, wide: number, s: Solid): Body {
  const size = s.r * 2 * wide;
  const [ux, uy] = [Math.cos(tilt) * (dir < 0 ? -1 : 1), Math.sin(tilt)];
  const from = (s.tail + s.r + s.r * BACK) * wide;
  return { x: p.x + ux * from, y: p.y + uy * from, ux, uy, size, front: ((s.nose - s.r) * wide - from) / size };
}

/** You leave it at least this fast. */
export const LEAST = 2.5;
const SPRINGY = 0.45;
/** Its own speed counts up to here: a hunter that darts to its place must not fling you across the sea. */
const FASTEST = 5;
/** On its back you slide to the tail, this fast. */
const SLIDE = 2.5;

/** Your speed after you hit it. `by` points out of it, `flight` is its own speed. */
export function bounced(v: Vec, by: Vec, flight: Vec, dir: number): Vec {
  const d = Math.hypot(by.x, by.y) || 1;
  const [nx, ny] = [by.x / d, by.y / d];
  const its = Math.max(-FASTEST, Math.min(FASTEST, flight.x * nx + flight.y * ny));
  const into = v.x * nx + v.y * ny - its;
  if (into >= LEAST) return v;
  const add = Math.max(LEAST, -into * SPRINGY) - into;
  const out = { x: v.x + nx * add, y: v.y + ny * add };
  if (ny < 0.6) return out;
  return { x: dir < 0 ? Math.max(out.x, SLIDE) : Math.min(out.x, -SLIDE), y: out.y };
}

/** How far a bump has moved it from its way, and how fast. */
export interface Sway { readonly y: number; readonly v: number }
export const STILL: Sway = { y: 0, v: 0 };
const PULL = 40;
const DAMP = 5;
export function settle(s: Sway, dt: number): Sway {
  const v = s.v + (-s.y * PULL - s.v * DAMP) * dt;
  return { y: s.y + v * dt, v };
}
