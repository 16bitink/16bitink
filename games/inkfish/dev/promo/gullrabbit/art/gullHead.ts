import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, unitPx, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, turn } from '../../seal/art/paint';
import { haze } from './gullPaint';
import { bulgeOf, EYE, type GullHead, type GullPose, headDir, headToOwn, HIP_PIVOT, jawToHead, NECK_BACK, NECK_FRONT, type Palette } from './gullRig';

/**
 * The gull's head and neck, painted as ONE silhouette so the neck can never
 * come apart from the head or the body: the crown's outline runs straight on
 * into the back of the neck, the throat into the chin, and the feathered chin
 * rides the lower mandible, so the throat stretches when the bill gapes.
 *
 * A great black-backed gull's head: a long, flat crown sloping into a heavy
 * bill, a small pale eye set high under a heavy brow. White plumage in washes:
 * a cool lilac shade on the back of the neck and under the chin, a soft
 * socket of shade round the eye, light on the crown and the throat, and thin
 * interior ink for the feather tracts and the swallowed rabbit's bulge.
 */

/** The crown's profile from the top of the bill's base back to the nape (head frame). */
const CROWN: readonly Pt[] = [
  { x: 29, y: -8 }, { x: 21, y: -14 }, { x: 9, y: -21.5 }, { x: -5, y: -26.5 }, { x: -19, y: -27.5 }, { x: -29.5, y: -22 }, { x: -34, y: -12 },
];
/** The neck leaves the head this wide apart, so it is as thick as the head is deep, whichever way the head turns. */
const NAPE: Pt = { x: -37, y: -1 };
const THROAT: Pt = { x: 3, y: 27 };
const CHIN: Pt = { x: 18, y: 23.5 };

const norm = (p: Pt): Pt => {
  const l = Math.hypot(p.x, p.y) || 1;
  return { x: p.x / l, y: p.y / l };
};
const add = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
const smooth = (v: number): number => {
  const c = Math.max(0, Math.min(1, v));
  return c * c * (3 - 2 * c);
};

const BACK_N = 10;
const FRONT_N = 14;
const SPAN = 3;
/** How much fuller than a straight taper the neck is at its middle, each side. */
const FULL = 8;

export interface HeadNeck {
  /** The closed outline, smoothed. */
  readonly shape: Pt[];
  /** The inked runs: crown and back of the neck; throat and chin. */
  readonly backInk: Pt[];
  readonly frontInk: Pt[];
  /** The two edges, head (index 0) to body. */
  readonly back: Pt[];
  readonly front: Pt[];
  /** The bulge's peak on the throat, its outward normal and size (0 when none). */
  readonly bulge: { readonly at: Pt; readonly n: Pt; readonly amount: number; readonly i: number };
}

/** The head-and-neck outline for a pose, in own units (before the drop). */
export function headNeck(p: GullPose): HeadNeck {
  const h = p.head;
  const nb = turn(NECK_BACK, HIP_PIVOT, p.lean);
  const nf = turn(NECK_FRONT, HIP_PIVOT, p.lean);
  // The back of the neck flows into the mantle heading back along it; the foreneck rises out of the breast.
  const into = norm(turn({ x: -1, y: 0.35 }, { x: 0, y: 0 }, p.lean));
  const up = norm(turn({ x: 0.4, y: -1 }, { x: 0, y: 0 }, p.lean));
  // The back of the neck: leaves the nape down and back (in the head's frame), enters the mantle from above.
  const nape = headToOwn(h, NAPE);
  const dBack = Math.hypot(nb.x - nape.x, nb.y - nape.y);
  // Each end's tangent is half the head's (or body's) own direction and half the straight line, so no pose kinks it.
  const chordBack = norm({ x: nb.x - nape.x, y: nb.y - nape.y });
  const leave = norm(add(norm(headDir(h, { x: -0.75, y: 1 })), chordBack, 1.6));
  const back = cubic(nape, add(nape, leave, 0.38 * dBack), add(nb, norm(add(into, chordBack, 1.3)), -0.4 * dBack), nb, BACK_N);
  // The front: up from the breast, arriving at the throat heading for the chin.
  const throat = headToOwn(h, THROAT);
  const dFront = Math.hypot(nf.x - throat.x, nf.y - throat.y);
  const chordFront = norm({ x: throat.x - nf.x, y: throat.y - nf.y });
  const toChin = norm(add(norm(headDir(h, { x: CHIN.x - THROAT.x, y: CHIN.y - THROAT.y })), chordFront, 0.6));
  const rise = cubic(nf, add(nf, norm(add(up, chordFront, 1.2)), 0.36 * dFront), add(throat, toChin, -0.28 * dFront), throat, FRONT_N);
  const front = [...rise].reverse();
  // The swallowed rabbit swells the throat: a soft rise that leaves both ends where they are.
  const b = bulgeOf(p.depth);
  const c = 0.2 + 0.6 * b.u;
  const amp = 30 * b.amount;
  const out = front.map((q, i) => {
    const a = front[Math.max(0, i - 1)]!;
    const z = front[Math.min(front.length - 1, i + 1)]!;
    const t = norm({ x: z.x - a.x, y: z.y - a.y });
    const v = i / (front.length - 1);
    const opp = back[Math.round(v * BACK_N)]!;
    const n = { x: -t.y, y: t.x };
    return (n.x * (q.x - opp.x) + n.y * (q.y - opp.y) > 0 ? n : { x: -n.x, y: -n.y });
  });
  const lift = (v: number): number => {
    const d = (v - c) / 0.55;
    const w = Math.abs(d) < 1 ? Math.cos((Math.PI / 2) * d) ** 2 : 0;
    return amp * w * smooth(v / 0.1) * smooth((1 - v) / 0.14);
  };
  // A full neck, thickest midway (a gull's neck is about as thick as its head is deep), plus the bulge.
  const full = (v: number): number => FULL * Math.sin(Math.PI * Math.max(0, Math.min(1, v)));
  const bulged = front.map((q, i) => add(q, out[i]!, lift(i / (front.length - 1)) + full(i / (front.length - 1))));
  const backBulged = back.map((q, i) => {
    const j = Math.round((i / BACK_N) * (FRONT_N));
    const opp = front[j]!;
    const dir = norm({ x: q.x - opp.x, y: q.y - opp.y });
    return add(q, dir, 0.12 * lift(i / BACK_N) + full(i / BACK_N));
  });
  const peakI = Math.max(1, Math.min(FRONT_N - 1, Math.round(c * FRONT_N)));
  const jawUnder = [jawToHead(h, { x: 16, y: 12.2 }), jawToHead(h, { x: 4, y: 8 })];
  const keys: Pt[] = [
    ...CROWN.map((q) => headToOwn(h, q)),
    ...backBulged,
    turn({ x: 92, y: -302 }, HIP_PIVOT, p.lean),
    ...[...bulged].reverse(),
    headToOwn(h, CHIN),
    ...jawUnder.map((q) => headToOwn(h, q)),
    headToOwn(h, { x: 31, y: 10 }),
    headToOwn(h, { x: 29, y: 1 }),
  ];
  const shape = smoothLoop(keys, SPAN);
  const iBack = CROWN.length + BACK_N;
  const iFront = iBack + 2;
  const iChin = iFront + FRONT_N + 2;
  return {
    shape,
    backInk: shape.slice(0, iBack * SPAN - 4),
    frontInk: shape.slice(iFront * SPAN + 6, iChin * SPAN + 1),
    back: backBulged,
    front: bulged,
    bulge: { at: bulged[peakI]!, n: out[peakI]!, amount: b.amount, i: peakI },
  };
}

/** Washes over the head, in the head's frame (clipped to the silhouette by the caller). */
function headWashes(ctx: CanvasRenderingContext2D): void {
  dab(ctx, -8, -20, 30, '255,255,255', 0.95);
  dab(ctx, -22, 8, 24, '146,150,182', 0.3);
  dab(ctx, 4, 24, 20, '140,146,178', 0.34);
  dab(ctx, 24, -3, 10, '150,152,180', 0.22);
  // A socket of shade under the heavy brow, and the brow's ridge catching the light.
  dab(ctx, EYE.x + 0.5, EYE.y - 0.5, 10.5, '112,116,148', 0.36);
  haze(ctx, [{ x: EYE.x - 10, y: EYE.y - 7.5 }, { x: EYE.x + 1, y: EYE.y - 8.2 }, { x: EYE.x + 11, y: EYE.y - 5.5 }], 6, '#ffffff', 0.85);
  dab(ctx, 14, 8, 9, '255,255,255', 0.6);
}

/** The swallowed rabbit's swelling: light on its top, shade under it, feathers parted round it. */
function bulgeWashes(ctx: CanvasRenderingContext2D, hn: HeadNeck): void {
  const { at, n, amount, i } = hn.bulge;
  if (amount < 0.03) return;
  const px = unitPx(ctx);
  const f = hn.front;
  const towardHead = norm({ x: f[Math.max(0, i - 2)]!.x - at.x, y: f[Math.max(0, i - 2)]!.y - at.y });
  dab(ctx, at.x - n.x * 14 + towardHead.x * 8, at.y - n.y * 14 + towardHead.y * 8, 24, '255,255,255', 0.85 * amount);
  dab(ctx, at.x - n.x * 12 - towardHead.x * 22, at.y - n.y * 12 - towardHead.y * 22, 26, '140,144,180', 0.34 * amount);
  for (const k of [14]) {
    const arc = f.slice(Math.max(0, i - 4), Math.min(f.length, i + 5)).map((q, j) => {
      const w = Math.sin((Math.PI * (j + 0.5)) / 9);
      return { x: q.x - n.x * k * (0.6 + 0.4 * w), y: q.y - n.y * k * (0.6 + 0.4 * w) };
    });
    softLine(ctx, arc, 1.1 * px, '#8f95b2', 0.42 * amount, 1);
    softLine(ctx, arc.map((q) => add(q, towardHead, 1.6)), 1.4 * px, '#ffffff', 0.6 * amount, 1);
  }
}

/** Feather tracts down the neck: faint lines between the edges, light above each. */
function neckFeathers(ctx: CanvasRenderingContext2D, hn: HeadNeck): void {
  const px = unitPx(ctx);
  const at = (v: number, f: number): Pt => {
    const b = hn.back[Math.round(v * BACK_N)]!;
    const fr = hn.front[Math.round(v * FRONT_N)]!;
    return lerpPt(b, fr, f);
  };
  for (const f of [0.3, 0.62]) {
    for (let k = 0; k < 2; k++) {
      const v0 = 0.2 + k * 0.34 + f * 0.08;
      const seg = [at(v0, f), at(v0 + 0.06, f + 0.015), at(v0 + 0.12, f + 0.02)];
      softLine(ctx, seg, 1 * px, '#8a91ad', 0.12, 1);
      softLine(ctx, seg.map((q) => ({ x: q.x + 1.2, y: q.y - 1 })), 1.3 * px, '#ffffff', 0.4, 1);
    }
  }
}

/** The head and neck: fill, washes and outline (own units, in the dropped frame). */
export function paintHeadNeck(ctx: CanvasRenderingContext2D, p: GullPose, boil: number): void {
  const hn = headNeck(p);
  const h = p.head;
  fillShape(ctx, hn.shape, '#f9fafc');
  within(ctx, hn.shape, () => {
    // The back of the neck in cool shade, the throat in light with a lilac rim, green bounce low down.
    // Form: cool lilac-grey on the shadow side, a soft core shade, white light and a sky-blue sheen on the lit side.
    haze(ctx, hn.back, 48, '#9096b6', 0.72);
    haze(ctx, hn.back.map((q, i) => lerpPt(q, hn.front[Math.round((i / BACK_N) * FRONT_N)]!, 0.32)), 24, '#b6bbd1', 0.32);
    haze(ctx, hn.front, 30, '#ffffff', 0.95);
    haze(ctx, hn.front.map((q, i) => lerpPt(q, hn.back[Math.round((i / FRONT_N) * BACK_N)]!, 0.06)), 9, '#dceafb', 0.75);
    const low = hn.front[hn.front.length - 3]!;
    dab(ctx, low.x, low.y, 40, '168,200,132', 0.16);
    neckFeathers(ctx, hn);
    bulgeWashes(ctx, hn);
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.a);
    headWashes(ctx);
    ctx.restore();
  });
  inkLine(ctx, hn.backInk, 1.3, 0.74, boil);
  inkLine(ctx, hn.frontInk, 1.25, 0.7, boil);
  // Ruffled throat feathers where the bulge stretches them.
  if (hn.bulge.amount > 0.1) {
    const { i } = hn.bulge;
    for (const j of [i - 3, i - 1, i + 1, i + 3]) {
      const q = hn.front[Math.max(1, Math.min(hn.front.length - 2, j))]!;
      const prev = hn.front[Math.max(0, Math.min(hn.front.length - 1, j - 1))]!;
      inkLine(ctx, [q, lerpPt(q, prev, 0.5), { x: lerpPt(q, prev, 0.9).x, y: lerpPt(q, prev, 0.9).y }], 0.9, 0.3 * hn.bulge.amount, boil);
    }
  }
}

// ---------------------------------------------------------------- the eye and the face's lines

/** The small pale eye with its bare red ring, a catchlight, the heavy frowning brow over it (head frame). */
export function paintEye(ctx: CanvasRenderingContext2D, pal: Palette, squint: number, boil: number): void {
  const { x, y } = EYE;
  const r = 4.2;
  const ring = r + 1.6;
  ctx.fillStyle = pal.ring;
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(x - 0.6, y - 0.6, 0.3, x, y, r);
  iris.addColorStop(0, '#fdf7d8');
  iris.addColorStop(0.55, '#f1e3a2');
  iris.addColorStop(0.9, '#cdb469');
  iris.addColorStop(1, '#8f7838');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of [[1.8, 1.6], [-2.2, 1.2], [1.2, -2.4]] as const) dab(ctx, x + dx, y + dy, 0.9, '150,120,50', 0.55);
  ctx.fillStyle = '#060608';
  ctx.beginPath();
  ctx.arc(x + 0.3, y + 0.1, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 1.3, y - 1.4, 0.85, 0, Math.PI * 2);
  ctx.fill();
  dab(ctx, x + 1.5, y + 1.3, 0.9, '255,255,255', 0.5);
  inkLine(ctx, smoothLoop([{ x: x - ring, y }, { x, y: y - ring }, { x: x + ring, y }, { x, y: y + ring }], 6), 0.9, 0.7, boil, true);
  // The brow: white feathers overhanging the top of the eye, lower at the front (the frown), its shadow on the iris.
  const browBack = { x: x - ring - 2.5, y: y - r * 0.85 };
  const browFront = { x: x + ring + 2.5, y: y - r * 0.05 };
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, ring + 0.6, 0, Math.PI * 2);
  ctx.clip();
  fillShape(ctx, [browBack, browFront, { x: browFront.x, y: y - ring - 3 }, { x: browBack.x, y: y - ring - 3 }], '#e9ebf2');
  softLine(ctx, [{ x: browBack.x, y: browBack.y + 1.1 }, { x: browFront.x, y: browFront.y + 1.1 }], 2.4, '#4a4038', 0.45, 2);
  if (squint > 0.01) {
    const ly = y + r * (1.15 - 1.25 * squint);
    fillShape(ctx, [{ x: x - ring - 1, y: ly + 0.8 }, { x: x + ring + 1, y: ly - 0.8 }, { x: x + ring + 1, y: y + ring + 2 }, { x: x - ring - 1, y: y + ring + 2 }], '#e4e6ee');
  }
  ctx.restore();
  inkLine(ctx, [{ x: browBack.x - 1.5, y: browBack.y - 0.6 }, browBack, browFront, { x: browFront.x + 1.2, y: browFront.y + 0.6 }], 1.2, 0.85, boil);
  if (squint > 0.01) {
    const ly = y + r * (1.15 - 1.25 * squint);
    inkLine(ctx, [{ x: x - ring, y: ly + 0.8 }, { x: x + ring, y: ly - 0.8 }], 1, 0.7, boil);
  }
}

/** The face's thin interior lines: the gape line, the ear coverts, feather tips on the crown (head frame). */
export function paintFaceLines(ctx: CanvasRenderingContext2D, h: GullHead, boil: number): void {
  const px = unitPx(ctx);
  inkLine(ctx, [{ x: 2, y: -2 }, { x: -6, y: 5 }, { x: -9, y: 13 }], 0.8, 0.14, boil);
  inkLine(ctx, [{ x: 26, y: -9 }, { x: 22, y: -2 }, { x: 24, y: 6 }], 0.8, 0.12, boil);
  for (const [cx, cy] of [[-14, -20], [-24, -14], [-2, -19], [-28, -2], [-18, 14], [0, 16]] as const) {
    softLine(ctx, [{ x: cx - 3, y: cy - 1 }, { x: cx, y: cy + 1 }, { x: cx + 3, y: cy - 0.5 }], 1 * px, '#9aa0bb', 0.18, 1);
  }
  // The chin's feathers stretched over the opening gape.
  if (h.gape > 0.15) {
    const a = jawToHead(h, { x: 10, y: 11 });
    inkLine(ctx, [{ x: 12, y: 21 }, { x: (12 + a.x) / 2, y: (21 + a.y) / 2 + 2 }, a], 0.8, 0.18 * Math.min(1, h.gape), boil);
  }
}

/**
 * The chin's feathers over the lower mandible's base (head frame, drawn after
 * the lower mandible), so the bill grows out of the feathered face: the
 * feather line runs diagonally down the mandible's side.
 */
export function paintChinCap(ctx: CanvasRenderingContext2D, h: GullHead, boil: number): void {
  const j = (x: number, y: number): Pt => jawToHead(h, { x, y });
  const edge = [j(22, 13), j(16, 8), j(10, 3.4), j(6, -0.4)];
  const cap = smoothLoop([{ x: 2, y: 25 }, ...edge, { x: 21, y: 12.8 }, { x: 14, y: 15 }, { x: 6, y: 17 }], 3);
  within(ctx, cap, () => {
    ctx.fillStyle = '#f9fafc';
    ctx.fillRect(-10, 0, 60, 50);
    headWashes(ctx);
  });
  inkLine(ctx, edge, 0.9, 0.5, boil);
  for (const u of [0.3, 0.6]) {
    const a = lerpPt(edge[1]!, edge[2]!, u);
    inkLine(ctx, [a, { x: a.x - 2, y: a.y + 1.6 }], 0.7, 0.3, boil);
  }
}
