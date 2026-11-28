import { CELL } from '../../sim/constants';
import { project } from '../../sim/geom';
import { ringOuter } from '../../sim/netCore';
import { refuse, type Refusal } from '../../sim/netGround';
import { halfWidth, sidewalkWidth } from '../../sim/roadGeom';
import type { Junction, Pt, Road, Terrain } from '../../sim/types';
import type { City } from '../state';
import { roadById } from '../state';

/**
 * The room a roundabout takes: the sim's own ring (netCore ringOuter) and its pavement, less what the crossroads
 * already covers. Real single-lane urban rings are 30 to 40 m across (FHWA Exhibit 6-19); the sim's street ring is 25 m.
 */
const STEP = 4; // plan px between samples: a cell is 40
const AREA = STEP * STEP;

/** Ground a ring may not take, in a player's words. */
const NO_GROUND: Readonly<Partial<Record<Terrain, string>>> = {
  '~': 'No room for a circle: the water is in the way',
  '#': 'No room for a circle: rock and old walls are in the way',
  h: 'No room for a circle: the old walls are in the way',
  p: 'No room for a circle: it would cut into the park',
  b: 'No room for a circle: it would cut into the beach',
};

export interface RingRoom {
  /** Cells of new land the ring takes beyond the crossroads. */
  readonly cells: number;
  /** What stands where the ring would go. */
  readonly blocked: Refusal | null;
  /** How far the ring and its pavement reach from the middle, plan px. */
  readonly reach: number;
}

const groundRoads = (c: City, j: Junction): readonly Road[] => j.arms.map((id) => roadById(c, id)).filter((r): r is Road => r !== undefined && !r.flyover);

/** On a road of the crossroads already, pavement included: no new land. */
const onArm = (roads: readonly Road[], p: Pt): boolean => roads.some((r) => project(r.line, p).d <= halfWidth(r) + sidewalkWidth(r));

/** The ground under a point: its nearest vertex's terrain. */
const groundAt = (c: City, p: Pt): Terrain | undefined => c.net.terrain[Math.round(p.y / CELL)]?.[Math.round(p.x / CELL)];

/** The new land a ring at this junction needs, and the first thing in its way. */
export function ringRoom(c: City, j: Junction): RingRoom {
  const roads = groundRoads(c, j);
  const reach = ringOuter(roads) + Math.max(0, ...roads.map(sidewalkWidth));
  let samples = 0;
  for (let dy = -reach; dy <= reach; dy += STEP) {
    for (let dx = -reach; dx <= reach; dx += STEP) {
      if (Math.hypot(dx, dy) > reach) continue;
      const p = { x: j.x + dx, y: j.y + dy };
      if (onArm(roads, p)) continue;
      const why = NO_GROUND[groundAt(c, p) ?? '.'];
      if (why) return { cells: 0, blocked: refuse(why, { gx: Math.round(p.x / CELL), gy: Math.round(p.y / CELL) }), reach };
      samples += 1;
    }
  }
  return { cells: (samples * AREA) / (CELL * CELL), blocked: null, reach };
}
