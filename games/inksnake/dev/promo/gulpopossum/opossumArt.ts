import { clumps, fingers, paintFur, type Pelt } from '../../../src/art/chapters/barrensCrittersBeast';
import { OPOSSUM } from '../../../src/art/chapters/barrensCrittersOpossumHead';
import { ellipseAt, beadEye, glaze } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { OPO_LEN, opoBottom, opoTop } from './story';

/**
 * The Virginia opossum from the side, facing +x: the game's top-down
 * opossum (chapters/barrensCrittersOpossum.ts, its paint box OPOSSUM) walked
 * round to the camera, painted with the game's own fur brush: a long white
 * pointed face with a pink nose, small black bead eyes in dark smudges, a
 * bare black round ear tipped pale, long whiskers; a shaggy grizzled grey
 * coat shot with white guard hairs, dark short legs and pale pink feet. The
 * 'alarm' face hisses, mouth open, rows of small white teeth and the long
 * canines. The body follows story.ts's outline, so the lump in the snake is
 * its shape. The tail is drawn apart (opossumDraw.ts).
 *
 * Art units; PER_ART world units to one. The body and head are one sprite
 * (origin at BODY_A along the axis); the legs are their own, hinged at the
 * shoulder and hip, so they can scrabble and trail.
 */
export const PER_ART = 5;
export const BODY_A = 390;
const O = OPOSSUM;

/** An axis place `a` (world units from the nose) as an art x about the sprite's origin. */
export const artX = (a: number): number => (BODY_A - a) / PER_ART;

/** The leg joints, along the axis (world units) and below it (art units). */
export const JOINTS = {
  foreNear: { a: 318, y: 11 },
  foreFar: { a: 296, y: 10 },
  hindNear: { a: 640, y: 12 },
  hindFar: { a: 618, y: 11 },
} as const;

const PELT: Pelt = {
  base: O.base, deep: O.deep, light: O.light,
  hair: (p, r) => {
    if (p.x > artX(235)) return r < 0.82 ? O.white : r < 0.95 ? O.face : O.light;
    if (p.x > artX(285)) return r < 0.35 ? O.white : r < 0.6 ? O.pale : r < 0.85 ? O.base : O.deep;
    return r < 0.14 ? O.dark : r < 0.3 ? O.deep : r < 0.62 ? O.base : r < 0.9 ? O.pale : O.warm;
  },
};
const LEG_PELT: Pelt = { base: O.leg, deep: O.dark, light: O.base, hair: (_p, r) => (r < 0.55 ? O.dark : r < 0.85 ? O.leg : O.base) };

/** The outline along story.ts's curves, nose to rump and back along the belly. */
function bodyShape(): Pt[] {
  const n = 80;
  const at = (i: number): number => 1 + ((OPO_LEN - 2) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -opoTop(at(i)) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), opoBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

const EYE = pt(artX(126), -4.8);
const EAR = pt(artX(212), -14);

function ear(d: Draw, far: boolean): void {
  const { pen } = d;
  const c = far ? pt(EAR.x + 4, EAR.y + 0.8) : EAR;
  // A bare round ear: a black leaf standing up off the skull, a thin pale rim, a pink hollow low in it.
  const shape = ellipseAt(c.x, c.y - 2, 3.5, 5.6, -0.3, 24);
  pen.fill(shape.map((p) => pt(p.x + 0.7, p.y + 1)), d.ink, 0.25);
  pen.fill(shape, O.ear, 1);
  if (!far) {
    pen.clipped(shape, () => {
      glaze(d, c.x + 0.2, c.y + 1.2, 1.5, 2.4, -0.3, O.noseDeep, 0.55);
      glaze(d, c.x - 1.4, c.y - 4.2, 1.2, 2.2, -0.3, O.earTip, 0.55);
    });
  }
  pen.stroke(closed(shape), 0.6, d.ink, 0.95, false);
}

/** Small teeth along an edge, pointing along `dir`. */
function teethAlong(d: Draw, from: Pt, to: Pt, n: number, len: (i: number) => number, dir: number): void {
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const p = pt(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u);
    const l = len(i);
    const tooth = [pt(p.x - 0.5, p.y), pt(p.x + 0.1, p.y + dir * l), pt(p.x + 0.5, p.y)];
    d.pen.fill(tooth, O.tooth, 1);
    d.pen.stroke(tooth, 0.2, d.ink, 0.85, false);
  }
}

/** The face: bead eye in its smudge, the pink nose, whiskers, and a shut mouth or a hiss. */
function face(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const tip = artX(0);
  if (alarm) {
    // The mouth gaping: a deep pink wedge between the lips, teeth up and down, the canines long.
    const lipU = [pt(tip - 1.4, 1.2), pt(tip - 8, 1.6), pt(tip - 15, 2.6), pt(tip - 22, 3.6)];
    const lipL = [pt(tip - 22, 8.6), pt(tip - 14, 7.6), pt(tip - 6, 5.8), pt(tip - 1.6, 2.6)];
    const mouth = [...lipU, ...lipL];
    pen.fill(mouth, O.mouthDeep, 1);
    pen.clipped(mouth, () => {
      glaze(d, tip - 14, 5.4, 7, 2.6, 0, O.mouth, 0.9);
      glaze(d, tip - 10, 6.2, 3.4, 1.2, 0, O.tongue, 0.95);
    });
    teethAlong(d, pt(tip - 4, 1.6), pt(tip - 21, 3.5), 6, (i) => (i === 0 ? 3 : 1.5), 1);
    teethAlong(d, pt(tip - 3, 5.4), pt(tip - 20, 8.4), 6, (i) => (i === 0 ? 2.6 : 1.4), -1);
    pen.stroke(closed(mouth), 0.4, d.ink, 0.9, false);
  } else {
    pen.stroke(cub(pt(tip - 1.2, 2.4), pt(tip - 8, 3.2), pt(tip - 16, 4.4), pt(tip - 24, 5.6), 10), 0.55, d.ink, 0.85, false);
  }
  // The nose, pink and wet, on the tip.
  const nose = ellipseAt(tip - 1.2, -0.2, 1.7, 1.9, 0.1, 16);
  pen.fill(nose, O.nose, 1);
  pen.clipped(nose, () => pen.crescent(nose, pt(-0.4, -0.5), () => pen.fill(nose, O.noseDeep, 0.6)));
  pen.dot(tip - 1.6, -0.9, 0.42, PAPER_FILL, 0.9);
  pen.stroke(closed(nose), 0.4, d.ink, 0.9, false);
  // The dark smudge round the eye, and the eye.
  glaze(d, EYE.x, EYE.y, 3.6, 2.2, 0.2, O.dark, 0.55);
  beadEye(d, EYE, alarm ? 1.3 : 1.15);
  // Whiskers, long and fine, fanning forward.
  for (let i = 0; i < 6; i++) {
    const root = pt(tip - 6.5 - i * 0.5, -0.2 + i * 0.5);
    const ang = -0.38 + i * 0.13;
    const len = 20 + (i % 3) * 3;
    const end = pt(root.x + Math.cos(ang) * len, root.y + Math.sin(ang) * len);
    pen.hair(cub(root, pt(root.x + len * 0.4, root.y + Math.sin(ang) * len * 0.2), pt(end.x - 2, end.y - 0.4), end, 8), 0.2, i % 2 ? O.pale : d.ink, 0.8);
  }
}

type BodyPose = 'calm' | 'alarm';

function drawBody(d: Draw, pose: BodyPose): void {
  const { pen } = d;
  ear(d, true);
  const shape = bodyShape();
  const lie = (p: Pt): number => Math.PI - 0.1 + Math.max(-0.5, Math.min(0.7, p.y / 24)) * 0.8;
  paintFur(d, PELT, {
    shape, n: 1900, len: 3.4, seed: 8302, tuft: 3, line: 1.3, dir: lie,
    wet: () => {
      // The grey coat darker down the back and over the shoulders, paler at the belly, the face white.
      glaze(d, -10, -9, 34, 6, 0, O.deep, 0.4);
      glaze(d, 16, -3, 12, 9, 0, O.deep, 0.28);
      glaze(d, -12, 12, 34, 5, 0, O.warm, 0.5);
      glaze(d, -24, 0, 16, 11, 0, O.deep, 0.22);
      glaze(d, artX(110), 1, 30, 9, 0, O.white, 0.92);
      glaze(d, artX(215), -6, 9, 7, 0, O.base, 0.7);
    },
    over: () => clumps(d, shape, lie, 190, 8303, 4.8, O.dark, O.white, (p) => (p.x > artX(230) ? 0 : 0.3 + 0.3 * Math.min(1, Math.abs(p.y) / 10))),
  });
  // The soft line where the white face meets the grizzled neck.
  pen.hair(cub(pt(artX(270), -14), pt(artX(254), -5), pt(artX(254), 5), pt(artX(270), 14), 10), 0.5, O.deep, 0.25);
  pen.clipped(shape, () => glaze(d, artX(105), 1.5, 34, 11, 0, O.white, 0.78));
  ear(d, false);
  face(d, pose === 'alarm');
}

export const OPOSSUM_BODY: SpriteArt<BodyPose> = { frame: 200, res: 7, poses: ['calm', 'alarm'], draw: drawBody };

/** Erases a part's root from y `from` to `to`, so it grows out of the body's fur. */
function fadeRoot(ctx: CanvasRenderingContext2D, from: number, to: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, from - 30, 80, to - from + 30);
  ctx.restore();
}

/** A pale pink foot, toes spread along +x from its base (the hind foot's thumb set apart, turned back). */
function foot(d: Draw, at: Pt, hind: boolean): void {
  const { pen } = d;
  const sole = ellipseAt(at.x + 1.2, at.y, hind ? 3.2 : 2.6, 1.9, 0.1, 14);
  pen.fill(sole, O.foot, 1);
  pen.clipped(sole, () => pen.crescent(sole, pt(-0.4, -0.6), () => pen.fill(sole, O.footDeep, 0.6)));
  pen.stroke(closed(sole), 0.4, d.ink, 0.9, false);
  fingers(d, pt(at.x + 3, at.y), 0, 0.9, hind ? [3.4, 4, 4, 3.4] : [3, 3.6, 3.8, 3.4, 2.8], 0.9, O.foot, O.deep);
  if (hind) fingers(d, pt(at.x - 1, at.y - 0.8), -2.3, 0, [2.6], 1, O.foot, O.foot);
}

function legFur(d: Draw, shape: Pt[], seed: number): void {
  paintFur(d, LEG_PELT, { shape, n: 110, len: 1.7, seed, tuft: 0.9, line: 0.7, dir: () => Math.PI / 2 + 0.2 });
}

/** The fore leg, hanging +y from the shoulder: short and dark, a pink hand. */
function drawFore(d: Draw): void {
  legFur(d, ribbon(cub(pt(0, -5), pt(0.6, 3), pt(0.4, 10), pt(0.6, 14.4), 12), (u) => 10 - 3.6 * u).shape, 8321);
  foot(d, pt(0.6, 15.4), false);
  fadeRoot(d.pen.ctx, -4, 4);
}

/** The hind leg, hanging +y from the hip: the haunch, the hock a little bent, the longer pink foot. */
function drawHind(d: Draw): void {
  legFur(d, ribbon(cub(pt(0.4, -6), pt(2.4, 3), pt(-0.6, 11), pt(-0.4, 15), 14), (u) => 12.6 - 5.6 * u).shape, 8331);
  foot(d, pt(-0.2, 16), true);
  fadeRoot(d.pen.ctx, -5, 4);
}

export const OPOSSUM_LEG: SpriteArt<'fore' | 'hind'> = { frame: 60, res: 7, poses: ['fore', 'hind'], draw: (d, pose) => (pose === 'fore' ? drawFore(d) : drawHind(d)) };

