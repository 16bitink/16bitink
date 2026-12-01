import { curveAt, type Key } from '../short';

/**
 * The tokay gecko's shape, shared by its painted art (gecko*.ts), the jaws
 * and the lump (story.ts, lump.ts): places along its axis `a` (world units
 * back from the snout) and heights `h` off it (up positive). A big, stout
 * gecko: a deep broad head with a huge eye, a short thick neck, a plump
 * trunk, the hips, and a thick banded tail tapering to a point.
 */
export interface AH {
  readonly a: number;
  readonly h: number;
}

const keys = (pts: readonly (readonly [number, number])[]): readonly Key[] => pts.map(([t, at]) => ({ t, at }));

export const GECKO_LEN = 760;
/** Where the head ends (the ear) and the tail starts (the vent). */
export const HEAD_LEN = 150;
export const TAIL_FROM = 450;

const TOP = keys([
  [0, 9], [5, 26], [16, 42], [36, 57], [60, 66], [86, 68], [115, 64], [140, 57], [162, 55], [190, 63], [240, 76], [300, 82], [370, 80], [420, 70], [450, 56],
  [480, 46], [540, 38], [620, 27], [700, 14], [745, 5], [760, 1],
]);
const BOTTOM = keys([
  [0, 11], [6, 26], [26, 38], [60, 46], [100, 50], [135, 49], [165, 48], [200, 57], [260, 68], [330, 72], [390, 66], [430, 52], [455, 40],
  [490, 34], [560, 27], [640, 18], [710, 9], [750, 3], [760, 1],
]);

const span = (k: readonly Key[]) => (a: number): number => (a <= 0 || a >= GECKO_LEN ? 0 : curveAt(k, a).at);
export const geckoTop = span(TOP);
export const geckoBottom = span(BOTTOM);

/** Its body outline, snout to tail tip along the top and back along the belly. */
export function outline(step = 6, tailCut = GECKO_LEN): AH[] {
  const top: AH[] = [];
  const bottom: AH[] = [];
  for (let a = 0; a <= tailCut; a += step) {
    top.push({ a, h: geckoTop(Math.max(0.5, a)) });
    bottom.push({ a, h: -geckoBottom(Math.max(0.5, a)) });
  }
  return [...top, ...bottom.reverse()];
}

/** The skin stretched over it: bridging the neck's waist and the folded legs, never inside it. */
const BRIDGE = 34;
const stretched = (f: (a: number) => number, legs: number) => (a: number): number => {
  let sum = 0;
  for (let i = -8; i <= 8; i++) sum += f(a + (i * BRIDGE) / 8);
  const fold = legs * (bump(a, 290, 90) + bump(a, 515, 80));
  return Math.max(f(a), sum / 17) + fold;
};
/** A soft bump `w` long centred at `c`. */
function bump(a: number, c: number, w: number): number {
  const x = (a - c) / w;
  return Math.abs(x) >= 1 ? 0 : Math.cos((x * Math.PI) / 2) ** 2;
}
/** The legs fold back along the flanks inside: they push the lump out a little below. */
export const skinTop = stretched(geckoTop, 8);
export const skinBottom = stretched(geckoBottom, 24);

// ---------------------------------------------------------------- the parts

/** The eye: centre and radius. */
export const EYE: AH & { readonly r: number } = { a: 62, h: 22, r: 24 };
/** The shut mouth: its line from the snout to the corner, below and behind the eye. */
export const MOUTH: readonly AH[] = [{ a: 3, h: -5 }, { a: 36, h: -14 }, { a: 72, h: -20 }, { a: 108, h: -22 }];
export const EAR: AH = { a: 128, h: 6 };

export type LegName = 'foreNear' | 'foreFar' | 'hindNear' | 'hindFar';
export const LEGS: readonly LegName[] = ['foreFar', 'hindFar', 'foreNear', 'hindNear'];

export interface LegBuild {
  /** Where it grows from, the two bones' lengths, which way the joint bends (+1 the elbow back, −1 the knee forward). */
  readonly root: AH;
  readonly upper: number;
  readonly lower: number;
  readonly bend: 1 | -1;
  /** Where its foot stands at rest, gripping the bark. */
  readonly foot: AH;
  /** The toes' fan: the middle toe's angle off straight down (towards the snout +), and their length. */
  readonly spread: number;
  readonly toe: number;
  readonly far: boolean;
}

export const LEG: Readonly<Record<LegName, LegBuild>> = {
  foreNear: { root: { a: 205, h: -26 }, upper: 64, lower: 58, bend: 1, foot: { a: 165, h: -116 }, spread: 0.5, toe: 44, far: false },
  foreFar: { root: { a: 186, h: -12 }, upper: 56, lower: 52, bend: 1, foot: { a: 140, h: -88 }, spread: 0.65, toe: 34, far: true },
  hindNear: { root: { a: 415, h: -22 }, upper: 74, lower: 66, bend: -1, foot: { a: 432, h: -120 }, spread: -0.45, toe: 48, far: false },
  hindFar: { root: { a: 398, h: -10 }, upper: 66, lower: 60, bend: -1, foot: { a: 420, h: -88 }, spread: -0.6, toe: 38, far: true },
};
