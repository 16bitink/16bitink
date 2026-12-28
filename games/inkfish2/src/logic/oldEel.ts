/** How the Old Eel picks a hole and how far its strike gets. Plain numbers, so a test can walk the whole arena. */
export interface Den { readonly x: number; readonly y: number; readonly ux: number; readonly uy: number }
export interface Knot { readonly x: number; readonly y: number; readonly r: number }
type Solid = (x: number, y: number) => number;

/** How far out its mouth comes. Its tail never leaves the hole. */
export const REACH = 12;
/** It takes a hole that sees you from this far, best from the middle distance. */
const NEAREST = 4;
const FARTHEST = 12.5;
const LIKED = 8.5;
/** How far to the side of its hole it can strike: the cosine of the angle. */
const TURN = 0.2;
const SIGHT_STEPS = 24;
/** It rather comes from somewhere new. */
const AGAIN = 3;
/** Mouth against knot. */
const BITE = 0.8;

function sees(solid: Solid, x: number, y: number, px: number, py: number): boolean {
  for (let i = 2; i < SIGHT_STEPS; i++) if (solid(x + ((px - x) * i) / SIGHT_STEPS, y + ((py - y) * i) / SIGHT_STEPS) < 0.2) return false;
  return true;
}

/** The hole it likes best to strike at this spot from, or none when you are out of its sight. With more `room` it strikes from farther off. */
export function pickDen<D extends Den>(dens: readonly D[], solid: Solid, px: number, py: number, last?: D, room = 1): D | undefined {
  let best: D | undefined;
  let score = Infinity;
  for (const h of dens) {
    const d = Math.hypot(px - h.x, py - h.y);
    if (d < NEAREST || d > FARTHEST * room || ((px - h.x) * h.ux + (py - h.y) * h.uy) / d < TURN || !sees(solid, h.x + h.ux, h.y + h.uy, px, py)) continue;
    const s = Math.abs(d - LIKED * room) + (h === last ? AGAIN : 0);
    if (s < score) [best, score] = [h, s];
  }
  return best;
}
export const inMouth = <K extends Knot>(knots: readonly K[], x: number, y: number): K | undefined => knots.find((k) => Math.hypot(k.x - x, k.y - y) < k.r + BITE);
/** The knot a strike from this hole at this spot bites, if any gets in the way before you do. */
export function knotInWay<K extends Knot>(den: Den, knots: readonly K[], solid: Solid, px: number, py: number): K | undefined {
  const far = Math.hypot(px - den.x, py - den.y);
  const [ux, uy] = [(px - den.x) / far, (py - den.y) / far];
  for (let d = 0.4; d < Math.min(REACH, far - 1); d += 0.2) {
    const knot = inMouth(knots, den.x + ux * d, den.y + uy * d);
    if (knot) return knot;
    if (d > 2 && solid(den.x + ux * d, den.y + uy * d) < -0.3) return undefined;
  }
  return undefined;
}
