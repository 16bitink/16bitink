import { createRng } from '../../../src/logic/rng';
import { fingers, grizzle, paintFur, type Pelt } from '../../../src/art/chapters/barrensCrittersBeast';
import { RACCOON } from '../../../src/art/chapters/barrensCrittersRaccoonHead';
import { ellipseAt } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { EAR_A, RAC_K, RAC_LEN, racBottom, racTop } from './story';

/**
 * The raccoon side on, facing +x: the game's top-down raccoon
 * (chapters/barrensCrittersRaccoon.ts, its paint box RACCOON) walked round
 * to the camera: a grizzled grey coat, darker down the humped back, a paler
 * buff-grey belly; the black bandit's mask from the bridge of the nose
 * round the eye and back to the cheek, white brows over it, a white muzzle
 * and chin, a dark stripe down the snout to the black nose; a bright black
 * eye in the mask; round ears rimmed white; dark legs and long-fingered
 * black hands. The mouth stays shut. The outline is story.ts's, so the lump
 * in the snake is its shape. Its ringed tail is drawn on its own
 * (raccoonDraw.ts).
 *
 * Art units; PER_ART world units to one. The body and head are one sprite
 * (origin at BODY_A along the axis); the legs are their own, hinged at the
 * shoulder and hip, so it can step, paddle and kick.
 */
export const PER_ART = 5 * RAC_K;
export const BODY_A = 320 * RAC_K;

export const R = RACCOON;
/** The belly's buff-grey, and the dark down the spine. */
const BELLY = '#b7ad9c';
const SPINE = '#3a3532';

/** The coat a shade darker and browner than the game's (its grey reads pale at this size): grizzled grey-brown. */
const COAT = { base: '#726a60', mid: '#5c554d', light: '#a8a196', warm: '#7e6852' } as const;
const PELT: Pelt = { base: COAT.base, deep: R.deep, light: COAT.light, hair: (_p, r) => grizzle(R.dark, COAT.base, COAT.light, COAT.warm, 0.12)(r) };
const LEG_PELT: Pelt = { base: '#4f4842', deep: R.dark, light: '#7a726a', hair: (_p, r) => grizzle(R.dark, '#4f4842', '#7a726a', R.warm, 0.1)(r) };

/** An axis place `a` (world units from the nose) as an art x about the sprite's origin. */
export const artX = (a: number): number => (BODY_A - a) / PER_ART;

/** The leg joints, along the axis (world units) and below it (art units). */
export const JOINTS = {
  foreNear: { a: 272 * RAC_K, y: 13 },
  foreFar: { a: 250 * RAC_K, y: 12 },
  hindNear: { a: 520 * RAC_K, y: 12 },
  hindFar: { a: 496 * RAC_K, y: 11 },
} as const;

const EYE = pt(artX(92 * RAC_K), -4.6);
const EAR = pt(artX(EAR_A), -18.4);

/** The outline along story.ts's curves, nose to rump and back along the belly. */
function bodyShape(): Pt[] {
  const n = 72;
  const at = (i: number): number => 1 + ((RAC_LEN - 2) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -racTop(at(i)) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), racBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

/** The black mask: from the bridge of the nose round the eye, sweeping back and down to the cheek. */
const MASK: readonly Pt[] = [
  pt(57.4, -3.2), pt(54.6, -6), pt(50, -8.2), pt(44.6, -8.8), pt(39.6, -7.6), pt(35.6, -4.6), pt(33, -0.6), pt(33.2, 3.4),
  pt(35.4, 5), pt(38, 3.6), pt(41, 1.6), pt(45, 0.6), pt(49.6, 0.4), pt(54, -0.2), pt(57.6, -1.4),
];
const inPoly = (poly: readonly Pt[], p: Pt): boolean => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
};

type Region = 'mask' | 'brow' | 'muzzle' | 'bridge' | 'cheek' | 'belly' | 'back' | 'coat';
const BROW = { c: pt(46.4, -10.2), rx: 8, ry: 2.2, tilt: 0.2 } as const;
const CHEEK = { c: pt(36.8, 7), rx: 4.6, ry: 2.8 } as const;
const inEllipse = (p: Pt, c: Pt, rx: number, ry: number, tilt = 0): boolean => {
  const [dx, dy] = [p.x - c.x, p.y - c.y];
  const [x, y] = [dx * Math.cos(tilt) + dy * Math.sin(tilt), -dx * Math.sin(tilt) + dy * Math.cos(tilt)];
  return (x / rx) ** 2 + (y / ry) ** 2 < 1;
};
/** The coat's top edge at art x (the back's outline), for the dark spine. */
const backAt = (x: number): number => -racTop(BODY_A - x * PER_ART) / PER_ART;

function region(p: Pt): Region {
  if (inPoly(MASK, p)) return 'mask';
  if (p.x > 50 && p.y < backAt(p.x) + 2.2) return 'bridge';
  if (inEllipse(p, BROW.c, BROW.rx, BROW.ry, BROW.tilt)) return 'brow';
  if (p.x > 55 || (p.x > 42 && p.y > 0.4)) return 'muzzle';
  if (inEllipse(p, CHEEK.c, CHEEK.rx, CHEEK.ry)) return 'cheek';
  if (p.x < 40 && p.y > 9 + 0.06 * (40 - p.x)) return 'belly';
  if (p.y < backAt(p.x) + 10) return 'back';
  return 'coat';
}

const HAIR: Readonly<Record<Region, (r: number) => string>> = {
  mask: (r) => (r < 0.85 ? R.mask : R.deep),
  bridge: (r) => (r < 0.6 ? R.dark : R.deep),
  brow: (r) => (r < 0.75 ? R.white : R.light),
  muzzle: (r) => (r < 0.6 ? R.white : r < 0.88 ? R.light : R.base),
  cheek: (r) => (r < 0.6 ? R.white : R.light),
  belly: (r) => (r < 0.2 ? R.base : r < 0.7 ? BELLY : R.light),
  back: (r) => grizzle(R.dark, R.deep, COAT.mid, COAT.warm, 0.1)(r),
  coat: (r) => grizzle(R.deep, COAT.base, COAT.light, COAT.warm, 0.12)(r),
};

/** The washes under the hairs: the dark back, the grey flank, the buff belly, and the face's markings. */
function coatWash(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const g = ctx.createLinearGradient(0, -24, 0, 22);
  g.addColorStop(0, SPINE);
  g.addColorStop(0.36, R.deep);
  g.addColorStop(0.42, COAT.mid);
  g.addColorStop(0.56, COAT.base);
  g.addColorStop(0.78, '#a49e94');
  g.addColorStop(1, BELLY);
  ctx.fillStyle = g;
  ctx.fillRect(-70, -30, 140, 60);
  // The face: white muzzle and chin, white brow and cheek, the black mask, the dark bridge.
  pen.fill([pt(54, -4), pt(70, -4), pt(70, 12), pt(42, 12), pt(42, 0.6), pt(50, 0.2)], R.white, 0.95);
  pen.fill(ellipseAt(BROW.c.x, BROW.c.y, BROW.rx, BROW.ry, BROW.tilt, 24), R.white, 0.95);
  pen.fill(ellipseAt(CHEEK.c.x, CHEEK.c.y, CHEEK.rx, CHEEK.ry, 0, 20), R.white, 0.9);
  pen.fill(MASK, R.mask, 0.97);
  pen.hair(Array.from({ length: 12 }, (_, i) => pt(50 + i, backAt(50 + i) + 0.9)), 1.8, R.dark, 0.85);
  // The humped back lit along its top, the haunch and shoulder rounded in shade, the belly in shade.
  glaze(ctx, -4, -22, 40, 3.2, 0, R.light, 0.22);
  glaze(ctx, -40, 0, 18, 15, 0, R.dark, 0.25);
  glaze(ctx, -36, -8, 10, 8, 0, R.light, 0.2);
  glaze(ctx, 8, 2, 12, 12, 0, R.dark, 0.18);
  glaze(ctx, -6, 21, 44, 3.4, 0, '#4a4440', 0.3);
}

/** The bright black eye in the mask: a glossy bead with a brown rim and two catchlights, so it shows on the black. */
function eye(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = alarm ? 3 : 2.5;
  const ball = ellipseAt(EYE.x, EYE.y, r * 1.08, r, 0, 24);
  pen.fill(ellipseAt(EYE.x, EYE.y, r * 1.5, r * 1.36, 0, 24), '#4a3424', 0.75);
  pen.fill(ball, '#080605', 1);
  pen.clipped(ball, () => glaze(ctx, EYE.x - r * 0.25, EYE.y + r * 0.5, r * 0.9, r * 0.5, 0, '#6a4630', 0.75));
  pen.dot(EYE.x + r * 0.32, EYE.y - r * 0.3, r * 0.32, PAPER_FILL, 1);
  pen.dot(EYE.x - r * 0.38, EYE.y + r * 0.42, r * 0.12, PAPER_FILL, 0.7);
  pen.stroke(closed(ball), 0.5, R.light, 0.5, false);
  if (alarm) pen.hair(cub(pt(EYE.x - 4.6, EYE.y - 4.6), pt(EYE.x - 1.6, EYE.y - 6.8), pt(EYE.x + 1.8, EYE.y - 6.8), pt(EYE.x + 4.8, EYE.y - 5), 8), 0.6, R.white, 0.9);
}

/** A raccoon's ear shape: low and round, barely narrowed at its top. */
const earShape = (c: Pt, rx: number, ry: number): Pt[] =>
  ellipseAt(c.x, c.y, rx, ry, -0.25, 28).map((p) => (p.y < c.y ? pt(c.x + (p.x - c.x) * (1 - 0.16 * ((c.y - p.y) / ry) ** 1.4), p.y) : p));

/** A round ear off the back of the crown: a dark grizzled back, its rim edged white; the far one a dark crescent behind it. */
function ear(d: Draw, far: boolean): void {
  const { pen } = d;
  const c = far ? pt(EAR.x - 4.4, EAR.y + 1.4) : EAR;
  const shape = earShape(c, 5.8, 5.2);
  pen.fill(shape.map((p) => pt(p.x + 0.6, p.y + 0.9)), d.ink, 0.25);
  pen.fill(shape, far ? R.deep : R.white, 1);
  if (far) {
    pen.fill(earShape(pt(c.x + 0.4, c.y + 0.6), 4.1, 3.7), R.dark, 0.85);
    pen.stroke(closed(shape), 0.55, d.ink, 0.8, false);
    return;
  }
  const inner = earShape(pt(c.x + 0.4, c.y + 0.9), 4, 3.6);
  pen.fill(inner, R.deep, 0.95);
  pen.clipped(inner, () => glaze(d.pen.ctx, c.x + 1, c.y + 1.6, 2, 2.4, 0, R.base, 0.6));
  // A few pale hairs in the ear, the white rim's fur.
  for (let i = 0; i < 6; i++) pen.hair([pt(c.x - 1 + i * 0.5, c.y + 3), pt(c.x - 0.2 + i * 0.6, c.y - 1 + i * 0.3)], 0.3, R.light, 0.6);
  pen.stroke(closed(shape), 0.7, d.ink, 0.9, false);
}

type BodyPose = 'calm' | 'alarm';

function drawBody(d: Draw, pose: BodyPose): void {
  const { pen } = d;
  ear(d, true);
  const shape = bodyShape();
  const nose = pt(artX(0), 0);
  paintFur(d, PELT, {
    shape, n: 3000, len: 3.2, seed: 9501, tuft: 3.4, line: 1.15,
    dir: (p) => (p.x > 36 ? Math.atan2(p.y - nose.y, p.x - nose.x) + Math.PI : Math.PI - 0.05 + Math.max(-0.6, Math.min(0.8, p.y / 26))),
    hair: (p, r) => HAIR[region(p)](r),
    wet: () => coatWash(d),
  });
  // Coarse guard hairs standing out of the humped back, dark with pale tips.
  const rng = createRng(9511);
  for (let i = 0; i < 90; i++) {
    const x = 34 - rng() * 92;
    const y = backAt(x) + 0.3 + rng() * 1.2;
    const tip = pt(x - 1.8 - rng() * 1.8, y - 1.4 - rng() * 1.8);
    pen.hair([pt(x, y), tip], 0.34, rng() < 0.7 ? R.dark : COAT.light, 0.85);
  }
  // The haunch's front edge and the shoulder's, light against shade.
  const arc = Array.from({ length: 16 }, (_, i) => {
    const th = -1.6 + (i / 15) * 2.7;
    return pt(-38 + Math.cos(th) * 15, 3 + Math.sin(th) * 16);
  });
  pen.hair(arc, 0.6, d.ink, 0.22);
  pen.hair(arc.map((p) => pt(p.x - 1.2, p.y)), 1.4, R.light, 0.12);
  pen.hair(cub(pt(14, -14), pt(9, -6), pt(8, 6), pt(11, 16), 12), 0.5, d.ink, 0.16);
  ear(d, false);
  head(d, pose === 'alarm');
}

/** The black nose on the snout's tip, the shut mouth, the white whiskers, the eye. */
function head(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const tip = artX(0);
  const nose = ellipseAt(tip - 1.6, -0.9, 2.6, 2.2, 0.2, 18);
  pen.fill(nose, R.nose, 1);
  pen.clipped(nose, () => glaze(ctx, tip - 1.4, -2, 1.3, 0.7, 0, '#8a8480', 0.8));
  pen.stroke(closed(nose), 0.5, d.ink, 0.9, false);
  // The mouth, shut: a short dark line back under the snout, the white chin under it.
  pen.stroke(cub(pt(tip - 2, 1.6), pt(tip - 3.4, 2.6), pt(tip - 6.4, 3.4), pt(tip - 9.4, 3.2), 8), 0.6, d.ink, 0.85, false);
  pen.hair(cub(pt(tip - 9, 4.8), pt(tip - 11.4, 5.8), pt(tip - 14.4, 6), pt(tip - 17.4, 5.6), 8), 0.4, R.deep, 0.5);
  // Whiskers, pale and stiff, from the muzzle.
  const rng = createRng(9521);
  for (let i = 0; i < 8; i++) {
    const root = pt(tip - 5.2 - rng() * 2.4, -1 + i * 0.45);
    const ang = -0.4 + i * 0.11 + (rng() - 0.5) * 0.08;
    const len = 9 + rng() * 5;
    const end = pt(root.x + Math.cos(ang) * len, root.y + Math.sin(ang) * len);
    const w = cub(root, pt(root.x + len * 0.4, root.y + Math.sin(ang) * len * 0.25), pt(end.x - 2, end.y - 0.6), end, 8);
    pen.hair(w, 0.42, d.ink, 0.3);
    pen.hair(w, 0.26, PAPER_FILL, 0.9);
  }
  eye(d, alarm);
}

export const RAC_BODY: SpriteArt<BodyPose> = { frame: 170, res: 7, poses: ['calm', 'alarm'], draw: drawBody };

/** Erases a part's root from y `from` to `to`, so it grows out of the body's fur. */
function fadeRoot(ctx: CanvasRenderingContext2D, from: number, to: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-30, from - 30, 60, to - from + 30);
  ctx.restore();
}

function legFur(d: Draw, shape: Pt[], seed: number): void {
  paintFur(d, LEG_PELT, { shape, n: 180, len: 1.5, seed, tuft: 0.9, line: 0.85, dir: () => Math.PI / 2 + 0.25 });
}

/** A black hand or foot: a rounded palm and long fingers fanned forward (+x), pale claws. */
function hand(d: Draw, at: Pt, palm: number, lens: readonly number[], spread: number): void {
  const { pen } = d;
  const p = ellipseAt(at.x, at.y, palm, palm * 0.62, 0.1, 18);
  pen.fill(p, R.paw, 1);
  pen.clipped(p, () => glaze(pen.ctx, at.x - palm * 0.3, at.y - palm * 0.3, palm * 0.6, palm * 0.3, 0, R.pawLit, 0.7));
  fingers(d, pt(at.x + palm * 0.55, at.y + 0.2), 0.12, spread, lens, 1.45, R.finger, R.claw);
  pen.stroke(closed(p), 0.45, d.ink, 0.9, false);
}

/** The fore leg from the shoulder: a stout grizzled arm, then the black hand, its fingers spread on the ground. */
function drawFore(d: Draw): void {
  legFur(d, ribbon(cub(pt(0, -6), pt(1, 6), pt(1.2, 13), pt(1.6, 20), 12), (u) => 11.5 - 5 * u).shape, 9531);
  hand(d, pt(2.8, 22), 3.6, [3.4, 4, 4.2, 3.9, 3], 1.15);
  fadeRoot(d.pen.ctx, -5, 4);
}

/** The hind leg from the hip: a heavy thigh and hock down to the heel, then the long black flat foot with five toes. */
function drawHind(d: Draw): void {
  legFur(d, ribbon(cub(pt(0.4, -7), pt(4, 6), pt(1, 15), pt(-2.6, 22), 14), (u) => 15 - 8 * u).shape, 9541);
  const foot = ribbon([pt(-5, 22.4), pt(1, 23.6), pt(6, 23.4)], (u) => 4.2 - 1.2 * u).shape;
  d.pen.fill(foot, R.paw, 1);
  d.pen.clipped(foot, () => glaze(d.pen.ctx, -1, 22, 4, 1.2, 0, R.pawLit, 0.6));
  d.pen.stroke(closed(foot), 0.5, d.ink, 0.9, false);
  fingers(d, pt(5.6, 23.4), 0.08, 0.9, [2.8, 3.4, 3.6, 3.2, 2.4], 1.4, R.finger, R.claw);
  fadeRoot(d.pen.ctx, -6, 5);
}

export const RAC_LEG: SpriteArt<'fore' | 'hind'> = { frame: 64, res: 7, poses: ['fore', 'hind'], draw: (d, pose) => (pose === 'fore' ? drawFore(d) : drawHind(d)) };

/** A tuft of grizzled grey hair puffed loose, along +x. */
function drawTuft(d: Draw): void {
  const rng = createRng(9551);
  for (let i = 0; i < 10; i++) {
    const a = -0.5 + rng();
    const l = 6 + rng() * 5;
    const p0 = pt(-4 + rng() * 2, -1 + rng() * 2);
    const tip = pt(p0.x + Math.cos(a) * l, p0.y + Math.sin(a) * l);
    d.pen.hair([p0, pt((p0.x + tip.x) / 2, (p0.y + tip.y) / 2 - 0.8), tip], 0.7, i % 3 === 0 ? R.dark : i % 3 === 1 ? R.base : R.pale, 0.95);
  }
}

export const RAC_TUFT: SpriteArt<'tuft'> = { frame: 28, res: 8, poses: ['tuft'], draw: drawTuft };
