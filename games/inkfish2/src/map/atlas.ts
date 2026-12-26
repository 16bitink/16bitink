import type { Block, Point, Terrain } from '../levels/types';

/** The sea a chapter's level map is drawn in, with a place for every level along one slope. */
export interface Atlas {
  readonly terrain: Terrain;
  /** Where each level's pearl hangs, first to last. */
  readonly nodes: readonly Point[];
  /** The way on to the next chapter, at the end of the slope. */
  readonly door: Point;
  /** The way back to the chapter before. */
  readonly back?: Point;
}

const GAP = 6.6;

/** Chapter 1: from the sunny shallows down to the next chapter's door. */
function reef(count: number): Atlas {
  const nodes = Array.from({ length: count }, (_, i): Point => [i * GAP, 1.2 - i * 1.35 + Math.sin(i * 1.9) * 1.5]);
  const door: Point = [count * GAP + 3, 1.2 - count * 1.35 - 0.5];
  const end = door[0] + 20;
  return {
    nodes, door,
    terrain: {
      world: { left: -22, right: end, bottom: -27, top: 9 },
      surface: 6.5,
      ground: [[-22, -2], [-8, -4.6], ...nodes.map(([x, y]): Point => [x, y - 5.4]), [door[0], door[1] - 5], [end, door[1] - 3]],
      masses: [[13, 8, 5.4, 4.2], [33, 5.6, 4.4, 2], [46, 8, 6, 4.8], [62, 2.6, 4.6, 2.1], [door[0] + 13, door[1] + 6, 8, 12]],
      caves: [{ path: [[door[0] - 4, door[1]], [door[0] + 14, door[1] - 1]], r: 3.4 }],
      vents: [[17, -8], [43, -14], [door[0] - 8, door[1] - 5]],
    },
  };
}

/** Chapter 2: out of the dark at the foot of the trees, up between the roots towards the light. */
function forest(count: number): Atlas {
  const back: Point = [-9, -10.6];
  const nodes = Array.from({ length: count }, (_, i): Point => [i * GAP, -9.4 + i * 1.15 + Math.sin(i * 1.9) * 1.3]);
  const door: Point = [count * GAP + 3, -9.4 + count * 1.15 + 0.4];
  const end = door[0] + 20;
  const trunks = Array.from({ length: Math.ceil((end + 10) / 17) }, (_, i) => -4 + i * 17);
  return {
    nodes, door, back,
    terrain: {
      biome: 'forest',
      world: { left: -30, right: end, bottom: -28, top: 9 },
      surface: 6.5,
      ground: [[-30, -13], [back[0], back[1] - 5], ...nodes.map(([x, y]): Point => [x, y - 5.6]), [door[0], door[1] - 5], [end, door[1] - 3]],
      masses: [[-24, -6, 7, 16], [door[0] + 13, door[1] + 4, 8, 14]],
      // Roots hang from trees above the picture and never touch the way itself.
      roots: trunks.map((x, i) => ({ path: [[x + 2, 13], [x, 4], [x + (i % 2 ? 4 : -3), 0.5 + (i % 3)]], r: 2.1, tip: 0.6 })),
      caves: [{ path: [[back[0] - 10, back[1]], [back[0] + 3, back[1]]], r: 3.2 }, { path: [[door[0] - 4, door[1]], [door[0] + 14, door[1] + 1]], r: 3.4 }],
    },
  };
}

/** Chapter 3: along under the ice, from hole to hole. */
function ice(count: number): Atlas {
  const back: Point = [-9, -3.4];
  const nodes = Array.from({ length: count }, (_, i): Point => [i * GAP, -1.6 - i * 0.75 + Math.sin(i * 1.9) * 1.6]);
  const door: Point = [count * GAP + 3, -1.6 - count * 0.75 - 0.6];
  const end = door[0] + 20;
  // Sheets with open water between them, where the light comes in.
  const sheets = Array.from({ length: Math.ceil((end + 24) / 19) }, (_, i) => ({ from: -24 + i * 19, to: Math.min(end - 2, -24 + i * 19 + 12), need: 1 + (i % 3) }));
  return {
    nodes, door, back,
    terrain: {
      biome: 'ice',
      world: { left: -30, right: end, bottom: -28, top: 9 },
      surface: 6.5,
      ground: [[-30, -5], [back[0], back[1] - 5], ...nodes.map(([x, y]): Point => [x, y - 5.6]), [door[0], door[1] - 5], [end, door[1] - 3]],
      masses: [[-24, 0, 7, 14], [door[0] + 13, door[1] + 5, 8, 13]],
      ice: sheets.filter((s) => s.to - s.from > 4),
      caves: [{ path: [[back[0] - 10, back[1]], [back[0] + 3, back[1]]], r: 3.2 }, { path: [[door[0] - 4, door[1]], [door[0] + 14, door[1] - 1]], r: 3.4 }],
    },
  };
}

/** Chapter 4: down the great street of the city, past its towers and through its gate. */
function city(count: number): Atlas {
  const back: Point = [-9, 0.6];
  const nodes = Array.from({ length: count }, (_, i): Point => [i * GAP, 1.6 - i * 1.05 + Math.sin(i * 1.9) * 1.4]);
  const door: Point = [count * GAP + 3, 1.6 - count * 1.05 - 0.6];
  const end = door[0] + 20;
  // Towers stand between the pearls of the street, some whole and some broken.
  const towers = nodes.slice(1).flatMap(([x, y], i): Block[] => (i % 2 ? [] : [[x - 4.4, y - 14, x - 2.2, y - 2.6 - (i % 3) * 0.6]]));
  // Bridges from tower to tower, high over the way.
  const bridges = nodes.flatMap(([x, y], i): Block[] => (i % 3 === 1 ? [[x - 3, y + 4.2, x + 5, y + 5.4]] : []));
  return {
    nodes, door, back,
    terrain: {
      biome: 'city',
      rough: 0.2,
      world: { left: -30, right: end, bottom: -28, top: 9 },
      surface: 6.5,
      ground: [[-30, -2], [back[0], back[1] - 5], ...nodes.map(([x, y]): Point => [x, y - 5.6]), [door[0], door[1] - 5], [end, door[1] - 3]],
      masses: [],
      blocks: [[-30, -20, -16, 12], ...towers, ...bridges, [door[0] + 5, door[1] - 12, end, door[1] + 9]],
      caves: [{ path: [[back[0] - 10, back[1]], [back[0] + 3, back[1]]], r: 3.2 }, { path: [[door[0] - 4, door[1]], [door[0] + 14, door[1]]], r: 3.4 }],
    },
  };
}

const ATLASES = [reef, forest, ice, city] as const;
export const atlasOf = (chapter: number, count: number): Atlas => (ATLASES[chapter - 1] ?? reef)(count);
