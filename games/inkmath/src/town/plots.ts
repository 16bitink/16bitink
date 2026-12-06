/**
 * Where things stand in the Coral Reef scene. One table: every spot is a point on
 * the sand (x, y = fractions of the backdrop, y is where the piece's feet touch)
 * and a kind that sets its height relative to Otto. Pieces higher up the sand
 * are drawn smaller and behind the ones lower down.
 */
export type Kind = 'building' | 'deco' | 'resident' | 'otto';

export interface Spot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly kind: Kind;
  /** Height in Otto heights, when the piece is not the usual size for its kind. */
  readonly h?: number;
  /** Draw order nudge: negative = flat on the ground under its neighbours. */
  readonly z?: number;
}

/** Otto's height as a fraction of the scene's height. */
export const OTTO_H = 0.17;
/** Usual height of each kind, in Otto heights. */
export const KIND_H: Readonly<Record<Kind, number>> = { building: 1.3, deco: 0.65, resident: 0.6, otto: 1 };

const SAND_TOP = 0.62;
const SAND_BOTTOM = 0.97;
/** Perspective: 0.75 on the far edge of the sand, 1 at the near edge. */
export const depthScale = (y: number): number => 0.75 + 0.25 * Math.min(1, Math.max(0, (y - SAND_TOP) / (SAND_BOTTOM - SAND_TOP)));

/** A spot's height as a fraction of the scene's height. */
export const spotHeight = (s: Pick<Spot, 'kind' | 'h' | 'y'>): number => OTTO_H * (s.h ?? KIND_H[s.kind]) * depthScale(s.y);

const spots = (list: readonly Spot[]): Readonly<Record<string, Spot>> => Object.fromEntries(list.map((s) => [s.id, s]));

/** Job rewards: the reef school on the left and the coral crane on the right assemble from their pieces. */
export const REWARD_PLOTS: Readonly<Record<string, Spot>> = spots([
  { id: 'bld-school', x: 0.31, y: 0.85, kind: 'building', h: 1.7 },
  { id: 'bld-school-floor', x: 0.31, y: 0.87, kind: 'building', h: 0.5, z: -2 },
  { id: 'bld-desks', x: 0.31, y: 0.85, kind: 'building', h: 0.6 },
  { id: 'bld-school-gate', x: 0.2, y: 0.82, kind: 'building', h: 1.05 },
  { id: 'bld-school-sign', x: 0.405, y: 0.88, kind: 'building', h: 0.8 },
  { id: 'bld-lamp', x: 0.37, y: 0.8, kind: 'building', h: 1.0 },
  { id: 'bld-school-bell', x: 0.26, y: 0.78, kind: 'building', h: 0.8 },
  { id: 'crane', x: 0.76, y: 0.85, kind: 'building', h: 1.75 },
  { id: 'crane-base', x: 0.76, y: 0.87, kind: 'building', h: 0.6, z: -1 },
  { id: 'crane-cab', x: 0.72, y: 0.82, kind: 'building', h: 0.95 },
  { id: 'crane-arm', x: 0.81, y: 0.83, kind: 'building', h: 0.8 },
  { id: 'crane-hook', x: 0.86, y: 0.86, kind: 'building', h: 0.7 },
  { id: 'crane-rope', x: 0.84, y: 0.8, kind: 'building', h: 0.45 },
  { id: 'crane-lamp', x: 0.67, y: 0.86, kind: 'deco', h: 0.8 },
]);

/** When the finished building is up, its pieces are hidden. */
export const PARTS_OF: Readonly<Record<string, readonly string[]>> = {
  'bld-school': ['bld-school-floor', 'bld-school-bell', 'bld-desks', 'bld-lamp'],
  crane: ['crane-base', 'crane-arm', 'crane-cab', 'crane-hook', 'crane-rope'],
};

/** Free plots for homes and decorations, across the open sand. */
export const FREE_PLOTS: readonly { readonly id: string; readonly x: number; readonly y: number }[] = [
  { id: 'f1', x: 0.41, y: 0.95 },
  { id: 'f2', x: 0.58, y: 0.74 },
  { id: 'f3', x: 0.61, y: 0.95 },
  { id: 'f4', x: 0.44, y: 0.7 },
  { id: 'f5', x: 0.54, y: 0.66 },
  { id: 'f6', x: 0.2, y: 0.95 },
  { id: 'f7', x: 0.5, y: 0.78 },
  { id: 'f8', x: 0.72, y: 0.95 },
  { id: 'f9', x: 0.66, y: 0.7 },
  { id: 'f10', x: 0.36, y: 0.68 },
];

/** Residents and Otto (in the middle of the town). */
export const RESIDENT_SPOTS: Readonly<Record<string, Spot>> = spots([
  { id: 'otto', x: 0.5, y: 0.86, kind: 'otto' },
  { id: 'pearl', x: 0.31, y: 0.96, kind: 'resident' },
  { id: 'mo', x: 0.24, y: 0.74, kind: 'resident' },
  { id: 'ziggy', x: 0.63, y: 0.78, kind: 'resident' },
  { id: 'bubbles', x: 0.47, y: 0.72, kind: 'resident' },
  { id: 'shelly', x: 0.68, y: 0.93, kind: 'resident' },
  { id: 'sandy', x: 0.84, y: 0.74, kind: 'resident' },
]);

/** Where a placed home or decoration stands. */
export const placedSpot = (item: string, plot: { x: number; y: number }, id: string): Spot => ({ id, x: plot.x, y: plot.y, kind: item.startsWith('home-') ? 'building' : 'deco', h: item.startsWith('home-') ? 1.1 : undefined });
