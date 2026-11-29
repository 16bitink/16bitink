/**
 * Room to widen a road later (the owner, November 29: "make a straight street and reserve space around it to make it
 * wider later"): the vertices beside a drawn road that its next wider kind would take, kept as free road reserve.
 * Pure: the view draws them on the ghost, and the road command reserves them as it builds.
 */
import { CELL } from '../sim/constants';
import { halfWidth, sidewalkWidth } from '../sim/roadGeom';
import type { Cell, RoadType } from '../sim/types';

/** The next wider kind a road can be rebuilt as. */
export const WIDER: Readonly<Partial<Record<RoadType, RoadType>>> = { street: 'avenue', avenue: 'boulevard' };

/** Paved width plus pavement, each side of the centre line. */
const outer = (type: RoadType): number => halfWidth({ type, oneWay: false }) + sidewalkWidth({ type });

/** Grid steps a road's edge moves out, each side, when it is rebuilt as `to`. */
export const roomSteps = (from: RoadType, to: RoadType): number => Math.max(1, Math.ceil((outer(to) - outer(from)) / CELL));

const key = (c: Cell): string => `${c.gx},${c.gy}`;

/** The vertices `steps` out on each side of a drawn path (its own vertices left out). */
export function roomBeside(path: readonly Cell[], steps: number): Cell[] {
  const on = new Set(path.map(key));
  const out = new Map<string, Cell>();
  path.forEach((p, i) => {
    // The path's direction here, from its neighbours: the room runs square to it.
    const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!;
    const dx = Math.sign(b.gx - a.gx), dy = Math.sign(b.gy - a.gy);
    for (let k = 1; k <= steps; k++) {
      for (const s of [1, -1]) {
        const c = { gx: p.gx - dy * k * s, gy: p.gy + dx * k * s };
        if (!on.has(key(c))) out.set(key(c), c);
      }
    }
  });
  return [...out.values()];
}
