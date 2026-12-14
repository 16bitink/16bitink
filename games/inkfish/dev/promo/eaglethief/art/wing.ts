import { type Pt } from '../../../../src/art/pen';
import { hair, type Ink, lerpPt, line, outline, quad, scallops, shadeIn, wash } from './ink';

/**
 * The raptors' wings as layered feather groups, in the game's pen (ink.ts) and the bird's own units (facing
 * right, y down). Built the way a wing is, back to front: the primaries (separate tapered, curved fingers of
 * different lengths, fanned with gaps), the secondaries (a row of rounded-tip feathers along the trailing
 * edge), the primary coverts over the fingers' roots, then the greater, median and lesser coverts in rows of
 * overlapping scallops that get smaller toward the rounded leading edge. The washes lighten toward the
 * leading edge; the trailing feathers are hatched on their shadow side. Every feather is a curved shape.
 */

const dir = (a: number): Pt => ({ x: Math.cos(a), y: Math.sin(a) });
const add = (p: Pt, d: Pt, k: number): Pt => ({ x: p.x + d.x * k, y: p.y + d.y * k });
const norm = (v: Pt): Pt => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};

export interface WingInk {
  /** From the leading edge back: lesser, median and greater coverts, then the flight feathers. */
  readonly lesser: string;
  readonly median: string;
  readonly greater: string;
  readonly flight: string;
  readonly alpha: number;
  /** Width of the primaries against the arm's chord (the eagle's broad, the osprey's narrow). */
  readonly finger: number;
  /** Their lengths, outermost first, against the hand's length. */
  readonly fingers: readonly number[];
  /** Radians between the fingers (how far they splay). */
  readonly splay: number;
}

export interface Wing {
  readonly root: Pt;
  /** Screen angles of the arm and the hand (radians, y down). */
  readonly arm: number;
  readonly hand: number;
  readonly armLen: number;
  readonly handLen: number;
  /** The arm's width, shoulder to trailing edge. */
  readonly chord: number;
  /** The far wing: behind the body, shaded down. */
  readonly far?: boolean;
}

/** One feather from `base` to `tip`, `w` wide: full by a quarter of the way, a rounded (or narrowed) tip, bowed. */
export function featherShape(base: Pt, tip: Pt, w: number, finger = 0, bow = 0): Pt[] {
  const d = { x: tip.x - base.x, y: tip.y - base.y };
  const len = Math.hypot(d.x, d.y) || 1;
  const u = { x: d.x / len, y: d.y / len };
  const n = { x: -u.y, y: u.x };
  const left: Pt[] = [];
  const right: Pt[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    let hw = (w / 2) * (0.55 + 0.45 * Math.min(1, s / 0.25)) * (1 - finger * 0.5 * Math.max(0, (s - 0.4) / 0.6));
    if (s > 0.78) hw *= Math.sqrt(Math.max(0.02, 1 - ((s - 0.78) / 0.22) ** 2));
    const c = add(add(base, u, len * s), n, w * bow * Math.sin(Math.PI * s));
    left.push(add(c, n, hw));
    right.push(add(c, n, -hw));
  }
  return [...left, ...right.reverse()];
}

interface FeatherOpts {
  readonly finger?: number;
  readonly bow?: number;
  readonly edge: number;
  /** Hatching on the feather's shadow half, 0 for none. */
  readonly shade: number;
  readonly shaft?: string;
}

function feather(k: Ink, base: Pt, tip: Pt, w: number, color: string, alpha: number, o: FeatherOpts): void {
  const shape = featherShape(base, tip, w, o.finger ?? 0, o.bow ?? 0);
  wash(k, shape, color, alpha);
  if (o.shade > 0) {
    const a = Math.atan2(tip.y - base.y, tip.x - base.x);
    const side = dir(a - Math.PI / 2);
    const half = [base, tip, add(tip, side, w), add(base, side, w)];
    shadeIn(k, shape, half, 4.5, a + 0.8, 0.9, o.shade);
  }
  if (o.shaft) hair(k, quad(lerpPt(base, tip, 0.12), add(lerpPt(base, tip, 0.5), dir(Math.atan2(tip.y - base.y, tip.x - base.x) + Math.PI / 2), w * (o.bow ?? 0) * 0.8), lerpPt(base, tip, 0.86), 6), 1, o.shaft, 0.6);
  outline(k, shape, o.edge);
}

/** Angle a turned toward b by t (the short way round). */
function turn(a: number, b: number, t: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

interface Edge {
  /** A point on the leading edge, u from the shoulder (0) through the wrist (0.5) to where the fingers start (1). */
  readonly at: (u: number) => Pt;
  /** The trailing direction there (square to the edge, toward the back). */
  readonly back: (u: number) => number;
  readonly wrist: Pt;
}

/** The leading edge: bowed forward over the arm, bending at the wrist and running on along the hand. */
function edgeOf(w: Wing): Edge {
  const wrist = add(w.root, dir(w.arm), w.armLen);
  const hand = add(wrist, dir(w.hand), w.handLen * 0.5);
  const c1 = add(lerpPt(w.root, wrist, 0.55), dir(w.arm + Math.PI / 2), w.chord * 0.38);
  const c2 = add(lerpPt(wrist, hand, 0.5), dir(w.hand + Math.PI / 2), w.chord * 0.08);
  const bez = (a: Pt, c: Pt, b: Pt, s: number): Pt => {
    const v = 1 - s;
    return { x: v * v * a.x + 2 * v * s * c.x + s * s * b.x, y: v * v * a.y + 2 * v * s * c.y + s * s * b.y };
  };
  const at = (u: number): Pt => (u <= 0.5 ? bez(w.root, c1, wrist, u * 2) : bez(wrist, c2, hand, (u - 0.5) * 2));
  const back = (u: number): number => {
    const p = at(Math.max(0, u - 0.01));
    const q = at(Math.min(1, u + 0.01));
    return Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2;
  };
  return { at, back, wrist };
}

/** A spread wing. */
export function drawWing(k: Ink, w: Wing, ink: WingInk): void {
  const e = edgeOf(w);
  const shade = w.far ? 0.6 : 0.38;
  const edge = w.far ? 1.7 : 2.1;
  const alpha = ink.alpha;
  const toBody = Math.atan2(w.root.y - e.wrist.y, w.root.x - e.wrist.x);
  // Primaries: separate fingers fanned across the hand, from square to the edge (inner) round to along the hand (outer).
  const n = ink.fingers.length;
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1);
    const u = 0.5 + 0.48 * v;
    const base = add(e.at(u), dir(e.back(u)), w.chord * 0.3);
    const a = turn(e.back(u) + 0.12, w.hand, 0.25 + 0.68 * v ** 0.9);
    const len = w.chord * (1.05 + 0.9 * ink.fingers[i]! * v ** 0.5);
    feather(k, base, add(base, dir(a), len), w.chord * ink.finger * (1.1 - 0.25 * v), ink.flight, alpha, { finger: 0.35 + 0.4 * v, bow: -0.18, edge, shade, shaft: '#d8c4a4' });
  }
  // Secondaries: rounded tips along the arm's trailing edge, swept a little toward the body.
  const sec = 8;
  for (let i = sec - 1; i >= 0; i--) {
    const u = 0.5 * ((i + 0.6) / sec);
    const base = add(e.at(u), dir(e.back(u)), w.chord * 0.25);
    const a = turn(e.back(u), toBody, 0.12);
    feather(k, base, add(base, dir(a), w.chord * (0.82 + 0.1 * Math.sin(Math.PI * u * 2))), (w.armLen / sec) * 1.9, ink.flight, alpha, { bow: -0.08, edge, shade, shaft: '#d8c4a4' });
  }
  // Coverts in rows over the feathers' roots: greater, then median, smaller and lighter toward the leading edge.
  const rows: readonly { readonly color: string; readonly from: number; readonly len: number; readonly n: number; readonly to: number }[] = [
    { color: ink.greater, from: 0.16, len: 0.5, n: 11, to: 0.86 },
    { color: ink.median, from: 0.1, len: 0.32, n: 12, to: 0.78 },
  ];
  for (const r of rows) {
    for (let i = r.n - 1; i >= 0; i--) {
      const u = r.to * ((i + 0.5) / r.n);
      const base = add(e.at(u), dir(e.back(u)), w.chord * r.from);
      const a = u <= 0.5 ? turn(e.back(u), toBody, 0.12) : turn(e.back(u) + 0.12, w.hand, 0.25 + 0.4 * ((u - 0.5) / 0.5));
      feather(k, base, add(base, dir(a), w.chord * r.len), ((r.to * (w.armLen + w.handLen * 0.5)) / r.n) * 1.9, r.color, alpha, { bow: -0.1, edge: edge * 0.9, shade: shade * 0.5 });
    }
  }
  // The lesser coverts: a band along the rounded leading edge, its inner side a row of small scallops.
  const span = 0.74;
  const lead = [...Array(19).keys()].map((i) => add(e.at((span * i) / 18), dir(e.back((span * i) / 18)), -w.chord * 0.05));
  const inner: Pt[] = [];
  const m = 12;
  for (let i = m; i >= 0; i--) {
    const u = (span * i) / m;
    const p = add(e.at(u), dir(e.back(u)), w.chord * (0.14 - 0.08 * (u / span) ** 2));
    if (i === m) inner.push(p);
    else {
      const prev = inner[inner.length - 1]!;
      inner.push(...quad(prev, add(lerpPt(prev, p, 0.5), dir(e.back(u)), w.chord * 0.05), p, 3).slice(1));
    }
  }
  const band = [...lead, ...inner];
  wash(k, band, ink.lesser, alpha);
  k.pen.clipped(band, () => scallops(k, add(e.at(span * 0.95), dir(e.back(span * 0.95)), w.chord * 0.02), add(e.at(0.02), dir(e.back(0.02)), w.chord * 0.06), 12, -3, 1, 0.45));
  outline(k, band, edge * 0.85);
  // The leading edge, heaviest: the pen pressed on the front of the wing.
  line(k, lead, w.far ? 2.6 : 3.8);
}

/** A wing folded along the side (perched): the long primaries crossing back, secondaries, coverts in rows. */
export function drawFoldedWing(k: Ink, shoulder: Pt, len: number, ink: WingInk): void {
  const s = shoulder;
  const along = dir(Math.PI + 0.1);
  const edge = 2.1;
  for (let i = 0; i < 5; i++) {
    const base = { x: s.x - len * 0.3 - i * 6, y: s.y + 20 + i * 5 };
    feather(k, base, add(base, along, len * (0.78 - i * 0.07)), 30, ink.flight, ink.alpha, { finger: 0.4, bow: 0.1, edge, shade: 0.4, shaft: '#d8c4a4' });
  }
  for (let i = 0; i < 7; i++) {
    const base = { x: s.x - i * 13, y: s.y + 30 + i * 2.5 };
    feather(k, base, add(base, dir(Math.PI - 0.5 + i * 0.03), len * 0.36), 32, ink.flight, ink.alpha, { bow: -0.1, edge, shade: 0.4 });
  }
  const rows: readonly [string, number, number, number][] = [[ink.greater, 0.28, 26, 18], [ink.median, 0.2, 22, 6], [ink.lesser, 0.13, 18, -6]];
  for (const [color, l, width, dy] of rows) {
    for (let i = 0; i < 7; i++) {
      const base = { x: s.x + 6 - i * 15, y: s.y + dy + i * 2.5 };
      feather(k, base, add(base, dir(Math.PI - 0.7), len * l), width, color, ink.alpha, { bow: -0.1, edge: edge * 0.9, shade: 0 });
    }
  }
  line(k, quad({ x: s.x + 8, y: s.y - 10 }, { x: s.x - len * 0.25, y: s.y - 22 }, { x: s.x - len * 0.6, y: s.y + 4 }, 10), 3.2);
}
