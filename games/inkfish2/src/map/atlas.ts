import type { Point, Terrain } from '../levels/types';

/** The sea the level map is drawn in: one long slope from the sunny shallows down to the next chapter's door. */
const GAP = 6.6;
const COUNT = 10;
/** Where each level's pearl hangs, first to last. */
export const NODES: readonly Point[] = Array.from({ length: COUNT }, (_, i) => [i * GAP, 1.2 - i * 1.35 + Math.sin(i * 1.9) * 1.5]);
/** The door to chapter 2, at the end of the slope. */
export const DOOR: Point = [COUNT * GAP + 3, 1.2 - COUNT * 1.35 - 0.5];
const END = DOOR[0] + 20;

export const ATLAS: Terrain = {
  world: { left: -22, right: END, bottom: -27, top: 9 },
  surface: 6.5,
  ground: [[-22, -2], [-8, -4.6], ...NODES.map(([x, y]): Point => [x, y - 5.4]), [DOOR[0], DOOR[1] - 5], [END, DOOR[1] - 3]],
  masses: [[13, 8, 5.4, 4.2], [33, 5.6, 4.4, 2], [46, 8, 6, 4.8], [62, 2.6, 4.6, 2.1], [DOOR[0] + 13, DOOR[1] + 6, 8, 12]],
  caves: [{ path: [[DOOR[0] - 4, DOOR[1]], [DOOR[0] + 14, DOOR[1] - 1]], r: 3.4 }],
  vents: [[17, -8], [43, -14], [DOOR[0] - 8, DOOR[1] - 5]],
};
