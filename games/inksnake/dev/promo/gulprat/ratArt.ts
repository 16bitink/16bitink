import { createRng } from '../../../src/logic/rng';
import { paintFur, type Pelt } from '../../../src/art/chapters/barrensCrittersBeast';
import { ellipseAt } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { RAT_K, RAT_LEN, ratBottom, ratTop } from './story';

/**
 * The bandicoot rat side on, facing +x: the game's top-down rat
 * (chapters/jungleCrittersRat.ts) walked round to the camera and drawn big
 * and chunky: a coarse, shaggy, grizzled grey-brown coat, darker down the
 * back, a paler buff-grey belly; a pointed snout with a pink nose and long
 * whiskers; a round dark eye with a catchlight; a round thin ear; pink
 * hands and feet with fine toes and pale claws. The mouth stays shut. The
 * outline is story.ts's, so the lump in the snake is its shape.
 *
 * Art units; PER_ART world units to one. The body and head are one sprite
 * (origin at BODY_A along the axis); the legs are their own, hinged at the
 * shoulder and hip, so it can step, paddle and kick.
 */
export const PER_ART = 5 * RAT_K;
export const BODY_A = 320 * RAT_K;

export const FUR = {
  base: '#71675c', deep: '#3b342d', light: '#a69c8f', dark: '#211c18', warm: '#806e5b', pale: '#bdb3a4', belly: '#ada291',
  nose: '#e2a49c', noseDeep: '#a4625e', skin: '#d6a096', skinDeep: '#93625b', earIn: '#c98f88', claw: '#efe7d8',
} as const;

const hair = (_p: Pt, r: number): string => (r < 0.18 ? FUR.dark : r < 0.36 ? FUR.deep : r < 0.7 ? FUR.base : r < 0.86 ? FUR.warm : FUR.pale);
const PELT: Pelt = { base: FUR.base, deep: FUR.deep, light: FUR.light, hair };
const LEG_PELT: Pelt = { base: '#5c5349', deep: FUR.dark, light: FUR.base, hair: (_p, r) => (r < 0.4 ? FUR.dark : r < 0.85 ? FUR.deep : FUR.base) };

/** An axis place `a` (world units from the nose) as an art x about the sprite's origin. */
export const artX = (a: number): number => (BODY_A - a) / PER_ART;

/** The leg joints, along the axis (world units) and below it (art units). */
export const JOINTS = {
  foreNear: { a: 285 * RAT_K, y: 13 },
  foreFar: { a: 262 * RAT_K, y: 12 },
  hindNear: { a: 530 * RAT_K, y: 11 },
  hindFar: { a: 505 * RAT_K, y: 10 },
} as const;

const EYE = pt(artX(96 * RAT_K), -4.6);
const EAR = pt(artX(198 * RAT_K), -19.6);

/** The outline along story.ts's curves, nose to rump and back along the belly. */
function bodyShape(): Pt[] {
  const n = 64;
  const at = (i: number): number => 1 + ((RAT_LEN - 2) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -ratTop(at(i)) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), ratBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

/** The vertical wash: a dark grizzled back, the grey-brown flank, a paler belly. */
function coatWash(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, -27, 0, 26);
  g.addColorStop(0, FUR.dark);
  g.addColorStop(0.22, FUR.deep);
  g.addColorStop(0.5, FUR.base);
  g.addColorStop(0.78, FUR.light);
  g.addColorStop(1, FUR.belly);
  ctx.fillStyle = g;
  ctx.fillRect(-70, -30, 140, 60);
  // The head a shade warmer, the snout paler.
  glaze(ctx, 44, -2, 18, 10, 0, FUR.warm, 0.35);
  glaze(ctx, 58, 1, 8, 5, 0, FUR.light, 0.4);
  // The haunch rounded in light and shade, the shoulder, sun along the back, the belly in shade.
  glaze(ctx, -42, -2, 18, 16, 0, FUR.deep, 0.3);
  glaze(ctx, -38, -9, 10, 8, 0, FUR.light, 0.28);
  glaze(ctx, 6, 0, 12, 13, 0, FUR.deep, 0.2);
  glaze(ctx, -6, -23, 40, 3, 0, FUR.pale, 0.32);
  glaze(ctx, -6, 23, 44, 3.4, 0, '#3e362e', 0.35);
}

function eye(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = alarm ? 3.4 : 2.7;
  const ball = ellipseAt(EYE.x, EYE.y, r * 1.08, r, 0, 24);
  // Bare dark skin round it, then the glossy black eye.
  pen.fill(ellipseAt(EYE.x - 0.2, EYE.y + 0.2, r * 1.5, r * 1.35, 0, 24), FUR.dark, 0.55);
  pen.fill(ball, '#0d0a09', 1);
  pen.clipped(ball, () => {
    glaze(ctx, EYE.x - r * 0.25, EYE.y + r * 0.5, r * 0.9, r * 0.5, 0, '#5a3a2c', 0.65);
    if (!alarm) pen.fill([pt(EYE.x - 5, EYE.y - 5), pt(EYE.x + 5, EYE.y - 5), pt(EYE.x + 5, EYE.y - r * 0.35), pt(EYE.x - 5, EYE.y - r * 0.5)], FUR.deep, 1);
  });
  pen.dot(EYE.x + r * 0.32, EYE.y - r * (alarm ? 0.38 : 0.05), r * 0.27, PAPER_FILL, 1);
  pen.dot(EYE.x - r * 0.35, EYE.y + r * 0.4, r * 0.1, PAPER_FILL, 0.6);
  pen.stroke(closed(ball), 0.6, d.ink, 0.9, false);
  // Alarmed, the lids fly up and the brow lifts.
  if (alarm) pen.hair(cub(pt(EYE.x - 4.4, EYE.y - 4), pt(EYE.x - 1.6, EYE.y - 6.2), pt(EYE.x + 1.8, EYE.y - 6.2), pt(EYE.x + 4.6, EYE.y - 4.6), 8), 0.6, d.ink, 0.75);
}

/** The round, thin ear, standing up off the crown; the far one a crescent behind it. */
function ear(d: Draw, far: boolean): void {
  const { pen } = d;
  const c = far ? pt(EAR.x + 3.4, EAR.y + 0.8) : EAR;
  const shape = ellipseAt(c.x, c.y, 5.6, 6.6, -0.25, 22);
  pen.fill(shape, far ? FUR.dark : '#6e5a55', 1);
  if (far) return;
  pen.fill(ellipseAt(c.x + 0.9, c.y + 0.8, 3.9, 4.9, -0.25, 18), '#a87e78', 0.9);
  pen.hair(cub(pt(c.x - 0.6, c.y - 3.4), pt(c.x + 1.6, c.y - 2), pt(c.x + 1.8, c.y + 1.6), pt(c.x + 0.4, c.y + 4), 8), 0.4, '#5a4642', 0.7);
  pen.clipped(shape, () => glaze(d.pen.ctx, c.x - 2, c.y + 2, 3, 3, 0, FUR.deep, 0.5));
  pen.stroke(closed(shape), 0.7, d.ink, 0.9, false);
}

type BodyPose = 'calm' | 'alarm';

function drawBody(d: Draw, pose: BodyPose): void {
  const { pen } = d;
  const { ctx } = pen;
  ear(d, true);
  ear(d, false);
  paintFur(d, PELT, {
    shape: bodyShape(), n: 1500, len: 3, seed: 9301, tuft: 2.2, line: 1.15,
    dir: (p) => Math.PI - 0.06 + Math.max(-0.6, Math.min(0.8, p.y / 26)) + (p.x > 34 ? 0.1 : 0),
    wet: () => coatWash(ctx),
  });
  // Coarse dark guard hairs standing out of the back, grizzled tips.
  const rng = createRng(9311);
  for (let i = 0; i < 70; i++) {
    const x = 40 - rng() * 100;
    const a = BODY_A - x * PER_ART;
    const y = -ratTop(a) / PER_ART + 0.4 + rng() * 1.2;
    pen.hair([pt(x, y), pt(x - 1.6 - rng() * 1.6, y - 1.2 - rng() * 1.6)], 0.32, rng() < 0.6 ? FUR.dark : FUR.pale, 0.8);
  }
  // The haunch's front edge and the shoulder's, light against shade.
  const arc = Array.from({ length: 16 }, (_, i) => {
    const th = -1.6 + (i / 15) * 2.7;
    return pt(-40 + Math.cos(th) * 16, 3 + Math.sin(th) * 17);
  });
  pen.hair(arc, 0.65, d.ink, 0.4);
  pen.hair(arc.map((p) => pt(p.x - 1.2, p.y)), 1.4, FUR.light, 0.22);
  pen.hair(cub(pt(10, -14), pt(4, -6), pt(3, 6), pt(6, 16), 12), 0.5, d.ink, 0.28);
  head(d, pose === 'alarm');
}

/** The pointed snout, the pink nose, the shut mouth, whiskers, the eye. */
function head(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const tip = artX(0);
  // The pink nose pad on the snout's tip, its nostril, the split lip under it.
  const nose = ellipseAt(tip - 1.6, -0.8, 2.6, 2.3, 0.2, 18);
  pen.fill(nose, FUR.nose, 1);
  pen.clipped(nose, () => glaze(ctx, tip - 1.2, -1.8, 1.4, 0.9, 0, '#fbe0da', 0.8));
  pen.stroke(closed(nose), 0.5, d.ink, 0.85, false);
  pen.stroke(cub(pt(tip - 2.4, -0.2), pt(tip - 1.6, 0.4), pt(tip - 0.8, 0.4), pt(tip - 0.3, -0.4), 6), 0.6, FUR.noseDeep, 1, false);
  // The mouth, shut: a short line back under the snout and the rounded chin.
  pen.stroke(cub(pt(tip - 2, 1.6), pt(tip - 3.2, 2.6), pt(tip - 6, 3.4), pt(tip - 9, 3.2), 8), 0.6, d.ink, 0.85, false);
  pen.hair(cub(pt(tip - 8.6, 4.6), pt(tip - 11, 5.6), pt(tip - 14, 5.8), pt(tip - 17, 5.4), 8), 0.4, FUR.deep, 0.6);
  // Whiskers, long and fine, from the muzzle, dark and pale.
  const rng = createRng(9321);
  for (let i = 0; i < 9; i++) {
    const root = pt(tip - 5.6 - rng() * 2.6, -1.6 + i * 0.45);
    const ang = -0.42 + i * 0.11 + (rng() - 0.5) * 0.08;
    const len = 13 + rng() * 7;
    const end = pt(root.x + Math.cos(ang) * len, root.y + Math.sin(ang) * len);
    pen.hair(cub(root, pt(root.x + len * 0.4, root.y + Math.sin(ang) * len * 0.25), pt(end.x - 2, end.y - 0.6), end, 8), 0.24, i % 3 === 0 ? FUR.pale : FUR.dark, 0.85);
    pen.dot(root.x, root.y, 0.32, FUR.dark, 0.8);
  }
  eye(d, alarm);
}

export const RAT_BODY: SpriteArt<BodyPose> = { frame: 160, res: 7, poses: ['calm', 'alarm'], draw: drawBody };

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

/** Fine pink toes fanned forward (+x) from `heel`, each with a pale claw. */
function toes(d: Draw, heel: Pt, lens: readonly number[], spread: number): void {
  const { pen } = d;
  lens.forEach((l, i) => {
    const ang = -spread / 2 + (spread * i) / Math.max(1, lens.length - 1);
    const tip = pt(heel.x + Math.cos(ang) * l, heel.y + 0.6 + Math.sin(ang) * l * 0.5);
    const toe = ribbon([heel, pt((heel.x + tip.x) / 2, (heel.y + tip.y) / 2 - 0.3), tip], (u) => 1.5 - 0.7 * u).shape;
    pen.fill(toe, FUR.skin, 1);
    pen.stroke(closed(toe), 0.4, d.ink, 0.85, false);
    pen.hair([tip, pt(tip.x + 1.1, tip.y + 0.5)], 0.45, FUR.claw, 1);
  });
}

function legFur(d: Draw, shape: Pt[], seed: number): void {
  paintFur(d, LEG_PELT, { shape, n: 140, len: 1.5, seed, tuft: 0.9, line: 0.85, dir: () => Math.PI / 2 + 0.25 });
}

/** The fore leg from the shoulder: a furred upper arm, a slim pink wrist and a hand of four long fingers. */
function drawFore(d: Draw): void {
  legFur(d, ribbon(cub(pt(0, -5), pt(0.6, 3), pt(0.8, 8), pt(1.2, 12), 12), (u) => 8 - 4.4 * u).shape, 9331);
  const wrist = ribbon([pt(1.2, 11), pt(1.6, 14), pt(2.2, 16)], (u) => 2.6 - 0.6 * u).shape;
  d.pen.fill(wrist, FUR.skin, 1);
  d.pen.stroke(closed(wrist), 0.45, d.ink, 0.85, false);
  toes(d, pt(2.4, 16), [3.4, 4, 3.8, 3], 0.9);
  fadeRoot(d.pen.ctx, -4, 4);
}

/** The hind leg from the hip: the furred shank down to the hock, then the long bare foot with five toes. */
function drawHind(d: Draw): void {
  legFur(d, ribbon(cub(pt(0.4, -5), pt(2.6, 4), pt(0.6, 11), pt(-2.8, 16), 14), (u) => 10 - 6.4 * u).shape, 9341);
  const foot = ribbon([pt(-4, 16.4), pt(0.5, 17.6), pt(5, 17.8)], (u) => 3 - 1.1 * u).shape;
  d.pen.fill(foot, FUR.skin, 1);
  d.pen.clipped(foot, () => glaze(d.pen.ctx, -2, 16, 3, 1.4, 0, FUR.skinDeep, 0.6));
  d.pen.stroke(closed(foot), 0.5, d.ink, 0.9, false);
  toes(d, pt(4.6, 17.6), [3.2, 3.8, 4, 3.6, 2.6], 1);
  fadeRoot(d.pen.ctx, -4, 5);
}

export const RAT_LEG: SpriteArt<'fore' | 'hind'> = { frame: 50, res: 7, poses: ['fore', 'hind'], draw: (d, pose) => (pose === 'fore' ? drawFore(d) : drawHind(d)) };

/** A tuft of coarse grey hair puffed loose, along +x. */
function drawTuft(d: Draw): void {
  const rng = createRng(9351);
  for (let i = 0; i < 9; i++) {
    const a = -0.5 + rng();
    const l = 6 + rng() * 5;
    const p0 = pt(-4 + rng() * 2, -1 + rng() * 2);
    const tip = pt(p0.x + Math.cos(a) * l, p0.y + Math.sin(a) * l);
    d.pen.hair([p0, pt((p0.x + tip.x) / 2, (p0.y + tip.y) / 2 - 0.8), tip], 0.7, i % 3 === 0 ? FUR.dark : i % 3 === 1 ? FUR.base : FUR.pale, 0.95);
  }
}

export const RAT_TUFT: SpriteArt<'tuft'> = { frame: 28, res: 8, poses: ['tuft'], draw: drawTuft };
