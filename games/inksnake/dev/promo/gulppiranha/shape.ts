import { curveAt, type Key } from '../short';

/**
 * The red-bellied piranha's shape, shared by its painted art (piranhaArt.ts),
 * the jaws and the lump (story.ts, lump.ts). It goes in tail first, so its
 * axis `a` runs from the tail fin's trailing edge (0, deepest in the mouth)
 * to the jutting lower jaw (PIRANHA_LEN); heights `h` off it, up positive.
 * About 330 deep at its deepest: as tall as the anaconda's jaws are long.
 */
export interface AH {
  readonly a: number;
  readonly h: number;
}

const keys = (pts: readonly (readonly [number, number])[]): readonly Key[] => pts.map(([t, at]) => ({ t, at }));

/** Where the tail stock meets the tail fin, and the fin's own trailing edge. */
export const PEDUNCLE_A = 150;
export const PIRANHA_LEN = 716;

/** The back: low over the tail stock, a high hump in front of the dorsal fin, then the steep blunt forehead. */
const TOP = keys([
  [150, 34], [190, 46], [240, 82], [300, 124], [360, 154], [420, 170], [480, 172], [540, 164], [590, 148],
  [630, 124], [660, 98], [684, 68], [700, 38], [708, 6], [710, -10],
]);
/** The belly: a deep keel, the throat, then the undershot chin. */
const BOTTOM = keys([
  [150, 36], [190, 48], [240, 84], [300, 120], [360, 142], [420, 152], [480, 154], [540, 148], [590, 136],
  [630, 114], [660, 90], [688, 64], [706, 44], [716, 26],
]);

export const bodyTop = (a: number): number => curveAt(TOP, a).at;
export const bodyBottom = (a: number): number => curveAt(BOTTOM, a).at;

/** The upper lip's tip, the lower jaw's (jutting past it), and the corner of the mouth. */
export const UPPER_LIP: AH = { a: 709, h: -12 };
export const LOWER_LIP: AH = { a: 716, h: -24 };
export const MOUTH_CORNER: AH = { a: 676, h: -30 };
/** The eye: big, high on the head. */
export const EYE: AH = { a: 640, h: 44 };
export const EYE_R = 25;

const smoothMax = (p: number, q: number): number => (p ** 8 + q ** 8) ** (1 / 8);

/** The tail fin folded flat in the mouth: about as thick as the tail stock. */
const folded = (a: number): number => 30 + (4 * a) / PEDUNCLE_A;

/** The whole fish's outline as the jaws and the lump meet it: above and below the axis. */
export function piranhaTop(a: number): number {
  if (a <= 0 || a >= PIRANHA_LEN) return 0;
  if (a < PEDUNCLE_A) return folded(a);
  return a > 710 ? 0 : smoothMax(bodyTop(a), 1);
}
export function piranhaBottom(a: number): number {
  if (a <= 0 || a >= PIRANHA_LEN) return 0;
  if (a < PEDUNCLE_A) return folded(a);
  return smoothMax(bodyBottom(a), 1);
}

/** The outline as skin stretched over it lies: bridging its hollows, never inside it. */
const BRIDGE = 72;
const stretched = (f: (a: number) => number) => (a: number): number => {
  let sum = 0;
  for (let i = -8; i <= 8; i++) sum += f(a + (i * BRIDGE) / 8);
  return Math.max(f(a), sum / 17);
};
export const skinTop = stretched(piranhaTop);
export const skinBottom = stretched(piranhaBottom);

// ---------------------------------------------------------------- the fins, for the art

const ah = (a: number, h: number): AH => ({ a, h });

/** The tail fin from the tail stock back: broad, its edge a shallow fork. */
export const TAIL_FIN: readonly AH[] = [
  ah(158, 32), ah(128, 54), ah(84, 92), ah(34, 124), ah(10, 134), ah(4, 116), ah(16, 74), ah(32, 30), ah(38, 0),
  ah(32, -30), ah(16, -74), ah(4, -116), ah(10, -134), ah(34, -124), ah(84, -92), ah(128, -54), ah(158, -32),
];
/** The dorsal fin, rounded, its front rays tallest. */
export const DORSAL_FIN: readonly AH[] = [
  ah(486, 168), ah(470, 214), ah(452, 246), ah(430, 254), ah(404, 240), ah(382, 210), ah(366, 176), ah(372, 158),
];
/** The little fleshy fin far back on the back. */
export const ADIPOSE_FIN: readonly AH[] = [ah(252, 88), ah(240, 112), ah(222, 118), ah(206, 102), ah(202, 64)];
/** The anal fin: long and low under the rear of the belly, red. */
export const ANAL_FIN: readonly AH[] = [
  ah(366, -140), ah(356, -188), ah(330, -196), ah(290, -178), ah(250, -150), ah(214, -118), ah(196, -60), ah(220, -84), ah(300, -118),
];
/** The pelvic fin under the belly. */
export const PELVIC_FIN: readonly AH[] = [ah(488, -150), ah(470, -190), ah(436, -206), ah(426, -190), ah(448, -156)];
/** The gill cover's back edge. */
export const GILL: readonly AH[] = [ah(602, 128), ah(590, 92), ah(584, 40), ah(586, -20), ah(596, -76), ah(612, -108)];
