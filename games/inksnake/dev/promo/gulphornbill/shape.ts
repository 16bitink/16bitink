/**
 * The rhinoceros hornbill's shape along its axis, shared by its sprite
 * (hornbillDraw.ts), the jaws and the lump (story.ts, lump.ts). It goes in
 * tail first, so `a` runs from the tail's tip (0) through the body and neck
 * to the head, then the casque and the bill's tip (MEAL_LEN). The numbers are
 * the game's own drawing (src/art/chapters/rainforestCrittersHornbill*.ts:
 * its 1.25 scale included), measured in its art units and set to world units
 * by PER. The bird is drawn from above, so the outline is the same either
 * side of the axis.
 */
/** World units per art unit of the hornbill's sprite (frame 1's bird is about as long as the egret short's). */
export const PER = 11.6;
/** The sprite's x (art units) where the tail's tip is. */
export const TAIL_TIP_X = -43.75;
/** The bill's tip: the end of the meal. */
const BILL_TIP_X = 48.75;
export const MEAL_LEN = (BILL_TIP_X - TAIL_TIP_X) * PER;
/** World units along the bird of the sprite's centre, where the body sits. */
export const BODY_A = -TAIL_TIP_X * PER;

const sq = (v: number): number => Math.sqrt(Math.max(0, v));
const ell = (x: number, c: number, rx: number, ry: number): number => ry * sq(1 - ((x - c) / rx) ** 2);

/** Half the bird's breadth at sprite x, art units. */
function half(x: number): number {
  const inTail = x >= TAIL_TIP_X && x <= -12.5;
  const round = x < TAIL_TIP_X + 1.4 ? sq(1 - ((TAIL_TIP_X + 1.4 - x) / 1.4) ** 2) : 1;
  const tail = inTail ? (4.5 + 2 * ((-12.5 - x) / (-12.5 - TAIL_TIP_X))) * round : 0;
  const c = x / 20;
  const body = Math.abs(c) <= 1 ? (11.4 * sq(1 - c * c)) * (1 - 0.32 * Math.max(0, -c) ** 1.5) : 0;
  const neck = ell(x, 18.1, 8.75, 7.25);
  const head = ell(x, 21.25, 8, 7.25);
  const f = (x - 26.9) / (BILL_TIP_X - 26.9);
  const bill = f >= 0 && f <= 1 ? 4.5 * (1 - f ** 1.7) : 0;
  const casque = ell(x, 31, 10.2, 6.2);
  return Math.max(tail, body, neck, head, bill, casque);
}

/** The bird's outline as the jaws and the lump meet it: above and below the axis, world units. */
export const hbTop = (a: number): number => (a <= 0 || a >= MEAL_LEN ? 0 : half(a / PER + TAIL_TIP_X) * PER);
export const hbBottom = hbTop;

/** The outline as skin stretched over it lies: bridging its hollows, never inside it. */
const BRIDGE = 110;
const stretched = (f: (a: number) => number) => (a: number): number => {
  let sum = 0;
  for (let i = -8; i <= 8; i++) sum += f(a + (i * BRIDGE) / 8);
  return Math.max(f(a), sum / 17);
};
export const skinTop = stretched(hbTop);
export const skinBottom = stretched(hbBottom);

/** Where its parts sit along the bird (world units along and off the axis). */
export interface AH {
  readonly a: number;
  readonly h: number;
}

/** The casque and bill's ridge down the middle of the swallowed bird. */
export const BILL_RIDGE: readonly AH[] = [{ a: 780, h: 0 }, { a: 900, h: 0 }, { a: 1010, h: 0 }];
/** The folded wings pressing out either side of the body. */
export const WING_RIDGES: readonly (readonly AH[])[] = [
  [{ a: 400, h: 85 }, { a: 530, h: 104 }, { a: 650, h: 85 }],
  [{ a: 400, h: -85 }, { a: 530, h: -104 }, { a: 650, h: -85 }],
];
