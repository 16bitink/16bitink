import type { Point } from '../levels/types';

/** Fish are solid. A body is a line from tail to nose, half as thick as the fish is big. Plain numbers, so a test can check them. */
export interface Body {
  readonly x: number;
  readonly y: number;
  /** Where the nose points, as a direction of length 1. */
  readonly ux: number;
  readonly uy: number;
  readonly size: number;
  /** How far the line runs ahead of the middle, for size 1. */
  readonly front: number;
}
const BACK = 1.15;
const NOSE = 1.2;
/** The jaws of a hunter are not part of its body: you have to be able to end up in them. */
export const JAWS = 0.75;
const THICK = 0.5;
/** Nothing of a fish is farther from its middle than this, for size 1. */
const REACH = NOSE + THICK;

export const bodyOf = (p: { readonly x: number; readonly y: number }, dir: number, tilt: number, size: number, front = NOSE): Body =>
  ({ x: p.x, y: p.y, ux: Math.cos(tilt) * (dir < 0 ? -1 : 1), uy: Math.sin(tilt), size, front });

/** A body from one place to another, this thick to each side. */
export function bodyBetween([ax, ay]: Point, [bx, by]: Point, half: number): Body {
  const far = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = far > 0 ? [(bx - ax) / far, (by - ay) / far] : [1, 0];
  const size = half / THICK;
  return { x: ax + ux * BACK * size, y: ay + uy * BACK * size, ux, uy, size, front: far / size - BACK };
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** The way fish `a` has to move so it no longer overlaps fish `b`. Nothing when they do not touch. */
export function apart(a: Body, b: Body): { readonly x: number; readonly y: number } | undefined {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const far = (a.size + b.size) * REACH;
  if (Math.abs(dx) > far || Math.abs(dy) > far) return undefined;
  const need = (a.size + b.size) * THICK;
  // The two nearest places on the lines: a few rounds of "nearest to the other" are plenty for fish.
  const along = a.ux * b.ux + a.uy * b.uy;
  let i = 0;
  let k = 0;
  for (let n = 0; n < 6; n++) {
    k = clamp(dx * b.ux + dy * b.uy + i * along, -BACK * b.size, b.front * b.size);
    i = clamp(k * along - dx * a.ux - dy * a.uy, -BACK * a.size, a.front * a.size);
  }
  const x = dx + a.ux * i - b.ux * k;
  const y = dy + a.uy * i - b.uy * k;
  const d = Math.hypot(x, y);
  if (d >= need) return undefined;
  if (d > 0.05) return { x: (x / d) * (need - d), y: (y / d) * (need - d) };
  // They cross: out to the side of `b` where most of `a` is.
  const side = dy * b.ux - dx * b.uy < 0 ? -1 : 1;
  return { x: -b.uy * side * need, y: b.ux * side * need };
}

/** Where the lips of a fish are. `reach` 1 is the nose, less is further back in the throat. */
export function lipsOf(p: { readonly x: number; readonly y: number }, dir: number, tilt: number, size: number, reach = 1): { x: number; y: number } {
  const [x, y] = [1.86 * reach, -0.16];
  return { x: p.x + dir * size * (x * Math.cos(tilt) - y * Math.sin(tilt)), y: p.y + size * (x * Math.sin(tilt) + y * Math.cos(tilt)) };
}
/** How close to the skin a hunter's lips must come, for a hunter of size 1. */
const TOUCH = 0.14;
/** Whether a mouth has really reached a body: nobody is bitten through open water. `touch` is how near is near enough, for a biter of size 1. */
export function reached(lips: { readonly x: number; readonly y: number }, b: Body, biter: number, touch = TOUCH): boolean {
  const [dx, dy] = [lips.x - b.x, lips.y - b.y];
  const k = clamp(dx * b.ux + dy * b.uy, -BACK * b.size, b.front * b.size);
  return Math.hypot(dx - b.ux * k, dy - b.uy * k) < b.size * THICK + biter * touch;
}

/** A player bites with the whole head, or somebody small could sit on it against a wall and never be caught. */
const HEAD: readonly (readonly [along: number, near: number])[] = [[1.86, 0.35], [1.3, 0.6], [0.75, 0.6]];
export const headReaches = (p: { readonly x: number; readonly y: number }, dir: number, tilt: number, size: number, b: Body): boolean =>
  HEAD.some(([along, near]) => reached({ x: p.x + dir * Math.cos(tilt) * along * size, y: p.y + Math.sin(tilt) * along * size }, b, size, near));

/** How much of the way the first fish gives: the bigger the other, the more. */
export const yields = (mine: number, other: number): number => other ** 2 / (mine ** 2 + other ** 2);
