import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { furEdge, hairs } from '../badger/badgerPaint';
import { CREAM_TONES, DARK_TONES, furWash, grizzle, M, rimLight } from './paint';

/**
 * The meerkat's head side on, facing +x, its origin at the nape (where the
 * body's neck joins): a rounded skull and a short, tapered muzzle ending in
 * a dark nose; the big dark eye with a wet catchlight, ringed by its dark
 * crescent patch, the patch tapering back towards the small dark crescent
 * ear; a pale cream face, brow and throat, the crown grizzled grey-tan. The
 * lower jaw swings on HINGE. The pup's head is rounder and shorter-snouted,
 * with bigger eyes and a fluffier edge.
 *
 *   'shut' / 'bite' / 'chomp' / 'wide' / 'grin'   the grown-up: mouth closed,
 *            jaws wide (a meal between them), jaws a little apart (chewing),
 *            startled (eye wide, ear back), pleased (eye half lidded)
 *   'biteTop' only the upper head and its teeth, as in 'bite': drawn over a
 *            meal held in the jaws, so the meal shows between them
 *   'pupShut' / 'pupWide' / 'pupChomp'   the pup
 */
export type HeadPose = 'shut' | 'bite' | 'chomp' | 'wide' | 'grin' | 'biteTop' | 'pupShut' | 'pupWide' | 'pupChomp';

interface Look {
  readonly gape: number;
  readonly eye: 'open' | 'wide' | 'half';
  readonly earBack: boolean;
  readonly pup?: boolean;
}

const LOOKS: Readonly<Record<HeadPose, Look>> = {
  shut: { gape: 0, eye: 'open', earBack: false },
  bite: { gape: 0.5, eye: 'open', earBack: false },
  chomp: { gape: 0.2, eye: 'open', earBack: false },
  wide: { gape: 0, eye: 'wide', earBack: true },
  grin: { gape: 0.14, eye: 'half', earBack: false },
  biteTop: { gape: 0.5, eye: 'open', earBack: false },
  pupShut: { gape: 0, eye: 'open', earBack: false, pup: true },
  pupWide: { gape: 0, eye: 'wide', earBack: true, pup: true },
  pupChomp: { gape: 0.22, eye: 'open', earBack: false, pup: true },
};

export const HINGE: Pt = pt(18, 9);
/** Between the open jaws, just behind their tips: where a bitten meal sits (head art units). */
export const GAP: Pt = pt(39, 11);
export const EYE: Pt = pt(23, -15);
const EAR: Pt = pt(-2, -11);
/** The pup's head: rounder and shorter (x, y scale about the nape). */
const PUP_K = { x: 0.88, y: 1.06 } as const;
const LINE = '#2e1d10';

/** The upper head: nape, the round crown, brow, down the short tapered muzzle to the nose, back along the upper lip to the hinge, the throat. */
const UPPER: readonly Pt[] = [
  ...cub(pt(-18, 14), pt(-23, -6), pt(-12, -29), pt(6, -33), 10),
  ...cub(pt(6, -33), pt(19, -36), pt(30, -30), pt(36, -21), 10).slice(1),
  ...cub(pt(36, -21), pt(42, -13), pt(49, -7), pt(54, -3), 10).slice(1),
  ...cub(pt(54, -3), pt(58, -1), pt(58, 4), pt(53, 5), 5).slice(1),
  ...cub(pt(53, 5), pt(44, 6), pt(31, 8), HINGE, 8).slice(1),
  ...cub(HINGE, pt(10, 17), pt(-4, 24), pt(-18, 14), 8).slice(1),
];
/** The lower jaw, shut: from the hinge along the lip to the chin's tip and back under the chin. */
const JAW: readonly Pt[] = [
  HINGE,
  ...cub(pt(22, 7.5), pt(31, 7), pt(41, 6), pt(49, 6), 8),
  ...cub(pt(49, 6), pt(48, 10), pt(42, 12), pt(36, 13), 6).slice(1),
  ...cub(pt(36, 13), pt(29, 15), pt(21, 17), pt(12, 18), 6).slice(1),
];

const turn = (pts: readonly Pt[], a: number, about: Pt): Pt[] =>
  pts.map((p) => pt(about.x + (p.x - about.x) * Math.cos(a) - (p.y - about.y) * Math.sin(a), about.y + (p.x - about.x) * Math.sin(a) + (p.y - about.y) * Math.cos(a)));

function tooth(d: Draw, root: Pt, len: number, dir: number, w: number): void {
  const tip = pt(root.x + Math.cos(dir) * len, root.y + Math.sin(dir) * len);
  const side = pt(-Math.sin(dir) * w / 2, Math.cos(dir) * w / 2);
  d.pen.fill([pt(root.x - side.x, root.y - side.y), tip, pt(root.x + side.x, root.y + side.y)], M.tooth, 1);
  d.pen.stroke([pt(root.x - side.x, root.y - side.y), tip, pt(root.x + side.x, root.y + side.y)], 0.3, LINE, 0.7, false);
}

function upperTeeth(d: Draw): void {
  for (const [x, len] of [[47, 4], [41, 2.3], [36, 2.1], [31, 1.9]] as const) tooth(d, pt(x, 6.4), len, Math.PI / 2 + 0.08, 1.9);
}

function mouth(d: Draw, gape: number): void {
  const { pen } = d;
  const lower = turn(JAW, gape, HINGE);
  const inside = [...cub(pt(51, 5.5), pt(41, 6.5), pt(30, 8), HINGE, 8), ...lower.slice(1, 9)];
  pen.fill(inside, M.mouthDeep, 1);
  pen.clipped(inside, () => glaze(pen.ctx, 32, 12 + gape * 9, 14, 6, gape, M.mouth, 0.8));
  upperTeeth(d);
  for (const [x, len] of [[45, 3.4], [39, 2.1], [34, 1.9]] as const) tooth(d, turn([pt(x, 6.2)], gape, HINGE)[0]!, len, -Math.PI / 2 + gape + 0.05, 1.7);
}

function jaw(d: Draw, gape: number): void {
  const { pen } = d;
  const lower = turn(JAW, gape, HINGE);
  const chin = turn([pt(34, 12)], gape, HINGE)[0]!;
  furWash(d, lower, chin, () => Math.PI + gape, 5100, 50, false, 3);
  pen.clipped(lower, () => glaze(pen.ctx, chin.x, chin.y, 20, 6, gape, M.cream, 0.85));
  pen.stroke(lower.slice(1), 0.8, LINE, 0.85, false);
}

/** The dark patch: a crescent ring round the eye, heavier below and in front, tapering back towards the ear. */
function patch(d: Draw, c: Pt, r: number): void {
  const { pen } = d;
  const R = r + 3.2;
  const ring: Pt[] = [];
  for (let k = 0; k <= 18; k++) {
    const a = -Math.PI * 0.62 + (k / 18) * Math.PI * 1.5;
    const swell = 1 + 0.22 * Math.max(0, Math.sin(a));
    ring.push(pt(c.x + 0.6 + Math.cos(a) * R * swell, c.y + 0.8 + Math.sin(a) * R * 0.92 * swell));
  }
  const shape = [...ring, ...cub(ring[ring.length - 1]!, pt(c.x - R - 2, c.y + 3), pt(c.x - R - 7, c.y + 2.5), pt(EAR.x + 6, EAR.y + 3), 8).slice(1), ...cub(pt(EAR.x + 6, EAR.y + 3), pt(c.x - R - 4, c.y - 1), pt(c.x - R, c.y - 3.5), ring[0]!, 8).slice(1)];
  pen.fill(shape, M.patch, 0.92);
  hairs(d, shape, 36, 5200, 2.2, () => Math.PI + 0.15, DARK_TONES, 0.3);
}

function eye(d: Draw, look: Look['eye'], c: Pt, r0: number): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = look === 'wide' ? r0 * 1.14 : r0;
  const ball = oval(c.x, c.y, r, r * 0.94, 22);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x + 1.2, c.y + 1.4, 0.4, c.x, c.y, r);
    g.addColorStop(0, M.irisLit);
    g.addColorStop(0.55, M.iris);
    g.addColorStop(1, '#120a04');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    pen.fill(oval(c.x + 0.6, c.y + 0.3, r * 0.5, r * 0.5, 16), '#040302', 1);
    if (look === 'half') pen.fill([pt(c.x - r - 1, c.y - r - 1), pt(c.x + r + 1, c.y - r - 1), pt(c.x + r + 1, c.y - 0.6), pt(c.x - r - 1, c.y + 0.4)], M.patch, 1);
  });
  pen.stroke(closed(ball), 0.6, M.line, 1, false);
  pen.hair(cub(pt(c.x - r - 0.8, c.y - 0.6), pt(c.x - r * 0.6, c.y - r - 1.4), pt(c.x + r * 0.6, c.y - r - 1.4), pt(c.x + r + 0.8, c.y - 0.3), 8), 0.7, M.patchLit, 0.9);
  if (look === 'half') pen.hair(cub(pt(c.x - r, c.y + 0.4), pt(c.x - 2, c.y + 1.2), pt(c.x + 2, c.y + 1.2), pt(c.x + r, c.y - 0.4), 8), 0.8, M.patchLit, 0.9);
  pen.dot(c.x - r * 0.32, look === 'half' ? c.y + 1.8 : c.y - r * 0.36, r * 0.25, PAPER_FILL, 1);
  pen.dot(c.x + r * 0.4, c.y + r * 0.46, r * 0.1, PAPER_FILL, 0.6);
}

function ear(d: Draw, back: boolean): void {
  const { pen } = d;
  const a = back ? 0.7 : 0;
  const rim = turn(cub(pt(EAR.x - 1, EAR.y + 7), pt(EAR.x - 6, EAR.y + 2), pt(EAR.x - 5, EAR.y - 6), pt(EAR.x + 1, EAR.y - 7), 10), a, pt(EAR.x + 2, EAR.y));
  const inner = turn(cub(pt(EAR.x + 1, EAR.y - 7), pt(EAR.x - 2, EAR.y - 2), pt(EAR.x - 2, EAR.y + 2), pt(EAR.x - 1, EAR.y + 7), 8), a, pt(EAR.x + 2, EAR.y));
  pen.fill([...rim, ...inner.slice(1, -1).reverse()], M.ear, 1);
  pen.hair(rim.slice(1, -1).map((p) => pt(p.x - 0.3, p.y)), 0.6, M.patchLit, 0.8);
  pen.stroke(rim, 0.7, LINE, 0.9, false);
}

function nose(d: Draw): void {
  const { pen } = d;
  const n = [...cub(pt(50, -5), pt(55, -7), pt(60, -3), pt(59, 1), 6), ...cub(pt(59, 1), pt(58, 5), pt(53, 6), pt(51, 3), 6).slice(1)];
  pen.fill(n, M.nose, 1);
  glaze(pen.ctx, 56, -4, 2.8, 1.5, 0.3, '#ffffff', 0.35);
  pen.dot(57.5, 1.4, 0.85, '#000000', 0.9);
}

function drawHead(d: Draw, pose: HeadPose): void {
  const { pen } = d;
  const { ctx } = pen;
  const look = LOOKS[pose];
  const top = pose === 'biteTop';
  const pup = look.pup === true;
  ctx.save();
  if (pup) ctx.scale(PUP_K.x, PUP_K.y);
  if (look.gape > 0 && !top) mouth(d, look.gape);
  if (!top) jaw(d, look.gape);
  furWash(d, UPPER, pt(12, -24), (x) => (x > 36 ? Math.PI - 0.25 : Math.PI + 0.1), 5000, 320, false, pup ? 5 : 3.8);
  pen.clipped(UPPER, () => {
    // The pale face, brow, cheek and throat; the grizzled crown; the tan ridge of the muzzle to the nose.
    glaze(ctx, 30, -1, 26, 11, -0.1, M.cream, 0.9);
    glaze(ctx, 6, 9, 18, 12, 0.3, M.cream, 0.8);
    glaze(ctx, 24, -27, 12, 4, -0.1, M.cream, 0.75);
    glaze(ctx, 2, -24, 22, 9, -0.2, M.grizzle, 0.5);
    glaze(ctx, 42, -11, 9, 3, 0.55, M.furMid, 0.55);
  });
  grizzle(d, UPPER, 140, 5005, 2.4);
  hairs(d, UPPER, 70, 5010, 2.6, () => Math.PI, CREAM_TONES, 0.3);
  patch(d, pup ? pt(EYE.x, EYE.y + 0.5) : EYE, pup ? 6.6 : 5.4);
  if (!pup) eye(d, look.eye, EYE, 5.4);
  ear(d, look.earBack);
  nose(d);
  for (const [x, y] of [[44, 1], [41, 2.4], [45, 3]] as const) pen.dot(x, y, 0.45, M.furDeep, 0.8);
  pen.hair([pt(44, 2), pt(55, 8), pt(66, 12)], 0.28, M.patch, 0.4);
  pen.hair([pt(42, 2), pt(54, 4), pt(68, 4)], 0.28, M.patch, 0.35);
  rimLight(d, UPPER, 0.4);
  // A light, firm contour, open at the nape and throat where the head meets the neck.
  pen.stroke(UPPER.slice(4, 42), 0.9, LINE, 0.85, false);
  furEdge(d, UPPER, pup ? 90 : 40, pup ? 4.5 : 2.6, 5020, pup ? M.grey : M.furMid, 0, pup ? 0.45 : 0.25);
  if (pup) furEdge(d, UPPER, 40, 4, 5030, M.cream, 0.75, 1);
  if (top) upperTeeth(d);
  ctx.restore();
  // The pup's eyes are drawn unsquashed, big and round.
  if (pup) eye(d, look.eye, pt(EYE.x * PUP_K.x, (EYE.y + 0.5) * PUP_K.y), 6.8);
}

export const MEERKAT_HEAD: SpriteArt<HeadPose> = {
  frame: 120, res: 5, poses: ['shut', 'bite', 'chomp', 'wide', 'grin', 'biteTop', 'pupShut', 'pupWide', 'pupChomp'], draw: drawHead,
};
