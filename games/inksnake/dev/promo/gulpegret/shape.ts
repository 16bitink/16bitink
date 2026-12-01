import { curveAt, type Key } from '../short';

/**
 * The great egret's shape along its axis, shared by its painted art
 * (egretArt.ts), the jaws and the lump (story.ts, lump.ts). It goes in tail
 * first, so `a` runs from the tail's tip (0) forward through the body to the
 * breast (EGRET_BODY), and on over what's left once its neck has folded back:
 * the head tucked on its shoulders, the dagger bill along the breast, the
 * long legs pressed out in front. World units; `h` up off the axis.
 */
export interface AH {
  readonly a: number;
  readonly h: number;
}

const keys = (pts: readonly (readonly [number, number])[]): readonly Key[] => pts.map(([t, at]) => ({ t, at }));

/** The body alone, tail to breast: slim, fullest under the wings. */
export const EGRET_BODY = 512;
const BODY_TOP = keys([[0, 8], [40, 30], [110, 58], [200, 80], [300, 92], [380, 92], [440, 82], [480, 62], [505, 30], [512, 0]]);
const BODY_BOTTOM = keys([[0, 8], [40, 20], [110, 46], [200, 78], [300, 100], [380, 104], [440, 94], [480, 72], [505, 38], [512, 0]]);
export const bodyTop = (a: number): number => (a <= 0 || a >= EGRET_BODY ? 0 : curveAt(BODY_TOP, a).at);
export const bodyBottom = (a: number): number => (a <= 0 || a >= EGRET_BODY ? 0 : curveAt(BODY_BOTTOM, a).at);

/** Over the shoulders, the folded neck and the tucked head; then the bill down the breast to its tip. */
const FOLD_TOP = keys([[300, 92], [340, 140], [390, 188], [440, 196], [490, 170], [540, 136], [600, 110], [650, 88], [690, 58], [715, 30], [740, 22]]);
/** The legs out in front, thin as spaghetti, to the toes' tips. */
export const MEAL_LEN = 900;
const LEGS = 24;

const smoothMax = (p: number, q: number): number => (p ** 8 + q ** 8) ** (1 / 8);

/** The whole egret's outline as the jaws and the lump meet it, folded up: above and below the axis. */
export function egretTop(a: number): number {
  if (a <= 0 || a >= MEAL_LEN) return 0;
  const fold = a > 300 && a < 740 ? curveAt(FOLD_TOP, a).at : 0;
  const legs = a > EGRET_BODY - 40 ? LEGS * Math.min(1, (MEAL_LEN - a) / 30) : 0;
  return Math.max(bodyTop(a), fold, legs);
}
export function egretBottom(a: number): number {
  if (a <= 0 || a >= MEAL_LEN) return 0;
  const legs = a > EGRET_BODY - 40 ? (LEGS + 4) * Math.min(1, (MEAL_LEN - a) / 30) : 0;
  return smoothMax(bodyBottom(a), legs);
}

/** The outline as skin stretched over it lies: bridging its hollows, never inside it. */
const BRIDGE = 110;
const stretched = (f: (a: number) => number) => (a: number): number => {
  let sum = 0;
  for (let i = -8; i <= 8; i++) sum += f(a + (i * BRIDGE) / 8);
  return Math.max(f(a), sum / 17);
};
export const skinTop = stretched(egretTop);
export const skinBottom = stretched(egretBottom);

/** Where its parts join the body (world units along and off the axis). */
export const JOINTS = {
  /** The neck's root, on top of the breast. */
  neck: { a: 470, h: 58 },
  /** The wings' shoulders. */
  shoulder: { a: 400, h: 70 },
  /** The knees, hidden in the belly feathers: the near leg a little forward. */
  hipNear: { a: 318, h: -70 },
  hipFar: { a: 290, h: -66 },
} as const satisfies Record<string, AH>;

/** The folded neck's line inside the lump: the S it makes, pushing through the stretched skin. */
export const FOLD_RIDGE: readonly AH[] = [
  { a: 476, h: 74 }, { a: 440, h: 128 }, { a: 380, h: 158 }, { a: 350, h: 176 }, { a: 384, h: 184 }, { a: 430, h: 178 }, { a: 490, h: 158 },
];
/** The bill's ridge down the breast. */
export const BILL_RIDGE: readonly AH[] = [{ a: 500, h: 150 }, { a: 590, h: 116 }, { a: 680, h: 66 }];
