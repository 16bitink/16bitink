import type { Pt } from '../sprites';

/**
 * The bat's build, in its own art units: a lesser short-nosed fruit bat
 * (Cynopterus, a fruit bat of the paradise flying snake's own forests; the
 * game's bat is rainforestCrittersBat.ts) seen from the back, its nose at the
 * origin facing +x, its body along −x, its right side (y > 0) down the
 * screen. The wings are a skeleton (shoulder, elbow, wrist, the three long
 * finger tips, the foot) in two poses: spread (the series' fruit bat,
 * boabats/fruitBat.ts, a little bigger) and folded back along its sides, the
 * fingers swept back past the rump and in towards the tail. Everything here is
 * pure geometry; story.ts times it.
 */

/** World units per art unit. */
export const BAT_K = 17;
/** The rump, art units from the nose. */
export const RUMP = 18;

/** Half the width seen from the back, nose (0) to the folded wingtips: muzzle, head, neck, shoulders with the folded forearms, chest, hips, the wingtips trailing. */
const KNOTS: readonly (readonly [number, number])[] = [
  [0, 0.4], [0.8, 1.1], [2, 1.9], [3.6, 2.7], [5, 3.0], [6.2, 2.8], [7.6, 4.2], [10, 5.0], [12.6, 4.9], [15, 4.4], [17, 3.6], [18.6, 2.9],
  [20.4, 2.0], [22.4, 1.2], [24.2, 0.6], [25, 0.2],
];
/** The outline's length (world units): the nose to the trailing wingtips. */
export const BAT_LEN = 25 * BAT_K;
/** Where the body ends and only the folded wingtips trail on (world units). */
export const RUMP_A = RUMP * BAT_K;

function knot(a: number): number {
  const u = a / BAT_K;
  if (u <= 0 || u >= 25) return 0;
  for (let i = 1; i < KNOTS.length; i++) {
    const k1 = KNOTS[i]!;
    if (u > k1[0]) continue;
    const k0 = KNOTS[i - 1]!;
    const s = (u - k0[0]) / (k1[0] - k0[0]);
    return BAT_K * (k0[1] + (k1[1] - k0[1]) * (1 - Math.cos(Math.PI * s)) * 0.5);
  }
  return 0;
}
/** Half its width at world place `a` behind the nose, either side of its spine (it's symmetric seen from the back). */
export const batTop = (a: number): number => knot(a);
export const batBottom = (a: number): number => knot(a);

// ---------------------------------------------------------------- the wing skeleton

export interface Wing {
  readonly shoulder: Pt;
  readonly elbow: Pt;
  readonly wrist: Pt;
  readonly d3: Pt;
  readonly d4: Pt;
  readonly d5: Pt;
  readonly foot: Pt;
}
type Joint = keyof Wing;
const JOINTS: readonly Joint[] = ['shoulder', 'elbow', 'wrist', 'd3', 'd4', 'd5', 'foot'];

/** Spread full on the downstroke: a span about three and a half times its body. */
const SPREAD: Wing = {
  shoulder: { x: -7.5, y: 3.4 }, elbow: { x: -12.3, y: 9.6 }, wrist: { x: -6.4, y: 15.7 },
  d3: { x: -13.4, y: 28.9 }, d4: { x: -21.1, y: 21.9 }, d5: { x: -21.6, y: 12.9 }, foot: { x: -17.4, y: 3.9 },
};
/** Folded: the forearm along its side, the wrist up by the neck, the fingers swept back past the rump and in. */
const FOLDED: Wing = {
  shoulder: { x: -7.5, y: 3.4 }, elbow: { x: -12.6, y: 4.6 }, wrist: { x: -5.0, y: 4.8 },
  d3: { x: -23.4, y: 1.1 }, d4: { x: -21.6, y: 2.4 }, d5: { x: -19.6, y: 3.4 }, foot: { x: -17.4, y: 3.4 },
};

/** Caught outside the lips as the body goes in, a folded wing's hand fans out behind the rump: the wingtip left to slurp. */
const FAN: Pick<Wing, 'd3' | 'd4' | 'd5'> = { d3: { x: -28.4, y: 9.6 }, d4: { x: -26.6, y: 6.0 }, d5: { x: -23.2, y: 3.4 } };

/**
 * One wing's skeleton, side +1 (down the screen) or −1: `fold` 0 spread .. 1
 * folded, `up` 0 the downstroke .. 1 the top of the upstroke (seen from the
 * back the raised wing is foreshortened and swung a little back), `trail`
 * art units the folded fingertips reach further back (one wingtip trails
 * the other, so it goes in last), `fan` 0 .. 1 how far its folded hand is
 * fanned out behind the rump.
 */
export function wingAt(side: number, fold: number, up: number, trail: number, fan = 0): Wing {
  const f = Math.max(0, Math.min(1, fold));
  const beat = up * (1 - f);
  const out = {} as Record<Joint, Pt>;
  for (const j of JOINTS) {
    const [s, k] = [SPREAD[j], FOLDED[j]];
    // Folding swings the hand in an arc (bowed out a little half-way), not straight across.
    const bow = Math.sin(Math.PI * f) * (j === 'wrist' || j[0] === 'd' ? 2.6 : 0);
    let p = { x: s.x + (k.x - s.x) * f - bow, y: s.y + (k.y - s.y) * f };
    const sh = SPREAD.shoulder;
    p = { x: p.x - (p.y - sh.y) * 0.14 * beat, y: sh.y + (p.y - sh.y) * (1 - 0.42 * beat) };
    if (j[0] === 'd') p = { x: p.x - trail * f * (j === 'd3' ? 1 : 0.6), y: p.y };
    if (fan > 0 && (j === 'd3' || j === 'd4' || j === 'd5')) p = { x: p.x + (FAN[j].x - p.x) * fan * f, y: p.y + (FAN[j].y - p.y) * fan * f };
    out[j] = { x: p.x, y: p.y * side };
  }
  return out;
}

/** The membrane's outline, as fruitBat.ts lays it: the leading edge, then scalloped between each finger and down to the foot. */
export function membraneOf(w: Wing): Pt[] {
  const sag = (a: Pt, b: Pt, k: number): Pt[] => {
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const n = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
    const c = { x: m.x + n.x * l * k, y: m.y + n.y * l * k };
    return Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return { x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y };
    });
  };
  const side = Math.sign(w.d3.y) || 1;
  const k = (v: number): number => v * side;
  const front = [{ x: w.shoulder.x + 1.2, y: w.shoulder.y }, { x: (w.shoulder.x + w.wrist.x) / 2 + 1.6, y: (w.shoulder.y + w.wrist.y) / 2 }, w.wrist];
  return [
    ...front,
    ...sag(w.wrist, w.d3, k(-0.04)).slice(1),
    ...sag(w.d3, w.d4, k(0.2)).slice(1),
    ...sag(w.d4, w.d5, k(0.2)).slice(1),
    ...sag(w.d5, w.foot, k(0.16)).slice(1),
    w.shoulder,
  ];
}
