/** Where a giant digs: a row of round holes along its body, so nothing of it is ever inside rock. */
export interface Drill { readonly x: number; readonly y: number; readonly r: number }

/** From the nose to the tail, for size 1: how far along, and how wide the hole is. */
const BODY: readonly (readonly [along: number, r: number])[] = [[1.7, 0.44], [1.25, 0.64], [0.6, 0.74], [-0.1, 0.72], [-0.8, 0.62], [-1.5, 0.5]];
const PAST = 0.3;

/** The spot just past the snout's own hole. Rock here means it digs head-on; brushing over the seabed does not count. */
export function snoutAt(q: { readonly x: number; readonly y: number }, dir: number, tilt: number, size: number): readonly [number, number] {
  const far = (BODY[0]![0] + BODY[0]![1]) * size + PAST;
  return [q.x + Math.cos(tilt) * (dir < 0 ? -1 : 1) * far, q.y + Math.sin(tilt) * far];
}

export function drills(q: { readonly x: number; readonly y: number }, dir: number, tilt: number, size: number): readonly Drill[] {
  const [ux, uy] = [Math.cos(tilt) * (dir < 0 ? -1 : 1), Math.sin(tilt)];
  return BODY.map(([along, r]) => ({ x: q.x + ux * along * size, y: q.y + uy * along * size, r: r * size }));
}
