import { createRng } from '../../../src/logic/rng';
import { clumps, grizzle, paintFur, type Pelt } from '../../../src/art/chapters/barrensCrittersBeast';
import { COYOTE } from '../../../src/art/chapters/dunesCrittersCoyoteHead';
import { ellipseAt, glaze } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { INK, PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { mix } from '../../../src/art/wash';
import { COY_K, COY_LEN, coyBottom, coyTop } from './story';

/**
 * The coyote side on, facing +x: the game's top-down coyote
 * (chapters/dunesCrittersCoyote.ts, its paint box COYOTE and its fur painter,
 * barrensCrittersBeast.paintFur) walked round to the camera: a long narrow
 * muzzle, tawny along the top, cream at the lips and throat, a black nose,
 * a slanted amber eye with the dark line from its front corner, big upright
 * pointed ears with rusty backs and pale insides; a grizzled coat of grey,
 * buff and black-tipped hairs with the darker saddle down the back and over
 * the shoulders, tawny low on the flanks and down the legs, a dark line
 * down the front of each foreleg, neat dog's paws. The outline is story.ts's,
 * so the lump in the snake is its shape.
 *
 * Art units; PER_ART world units to one. The body and head are one sprite
 * (origin at BODY_A along the axis); the legs are their own, hinged at the
 * shoulder and hip, so they can fold and trot.
 */
export const PER_ART = 5 * COY_K;
export const BODY_A = 421 * COY_K;
export const K = COYOTE;

/** An axis place `a` (world units from the nose) as an art x about the sprite's origin. */
export const artX = (a: number): number => (BODY_A - a) / PER_ART;

/** The leg joints, along the axis (world units) and below it (art units). */
export const JOINTS = {
  foreNear: { a: 470 * COY_K, y: 13 },
  foreFar: { a: 452 * COY_K, y: 12 },
  hindNear: { a: 735 * COY_K, y: 8 },
  hindFar: { a: 715 * COY_K, y: 7 },
} as const;
/** Where the feet stand below the axis, art units: the ground. */
export const GROUND_Y = 57;

export const EYE = pt(artX(150 * COY_K), -7);

/** The outline along story.ts's curves, nose to rump and back along the belly. */
function bodyShape(): Pt[] {
  const n = 96;
  const at = (i: number): number => 1 + ((COY_LEN - 2) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -coyTop(at(i)) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), coyBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

/** Where the cream underside begins, art y at art x: the lips and throat on the head and neck, low along the chest and belly. */
const CREAM_LINE: readonly (readonly [number, number])[] = [
  [86, 1.2], [70, 2.2], [58, 2.6], [50, 3], [40, 5], [28, 7.5], [16, 10.5], [4, 15.5], [-8, 19.5], [-20, 19], [-34, 13], [-46, 10.5], [-58, 13], [-72, 12], [-90, 6],
];
function creamLine(x: number): number {
  for (let i = 1; i < CREAM_LINE.length; i++) {
    const [x1, y1] = CREAM_LINE[i]!;
    const [x0, y0] = CREAM_LINE[i - 1]!;
    if (x >= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return CREAM_LINE[CREAM_LINE.length - 1]![1];
}
/** The top of the outline at art x, art y (negative). */
const topAt = (x: number): number => -coyTop(BODY_A - x * PER_ART) / PER_ART;

const flank = grizzle(K.dark, K.base, K.light, K.tawny, 0.3);
const hair = (p: Pt, r: number): string => {
  const below = p.y - creamLine(p.x);
  if (below > 1) return r < 0.7 ? K.cream : K.pale;
  if (below > -1.5) return r < 0.4 ? K.pale : r < 0.75 ? K.tawny : K.cream;
  const fromTop = p.y - topAt(p.x);
  // The muzzle's tawny bridge; the crown and cheeks grizzled.
  if (p.x > 56 && fromTop < 3.2) return r < 0.6 ? K.tawny : r < 0.85 ? K.rust : K.base;
  // The saddle: darker, black-tipped hairs down the back and over the shoulders.
  if (p.x < 30 && fromTop < 7) return r < 0.36 ? K.dark : r < 0.7 ? K.saddle : r < 0.9 ? K.base : K.light;
  // Tawny low on the flank, above the cream.
  if (below > -5) return r < 0.12 ? K.saddle : r < 0.55 ? K.tawny : r < 0.85 ? K.base : K.light;
  return flank(r);
};
const PELT: Pelt = { base: K.base, deep: K.deep, light: K.light, hair };

/** The washes under the hairs: the saddle, the grizzled flank, the tawny lower flank and the cream underside. */
function coatWash(d: Draw): void {
  const { ctx } = d.pen;
  const g = ctx.createLinearGradient(0, -24, 0, 24);
  g.addColorStop(0, K.saddle);
  g.addColorStop(0.22, mix(K.saddle, K.base, 0.5));
  g.addColorStop(0.45, K.base);
  g.addColorStop(0.72, mix(K.base, K.tawny, 0.6));
  g.addColorStop(1, K.cream);
  ctx.fillStyle = g;
  ctx.fillRect(-100, -40, 200, 80);
  const under = [...Array.from({ length: 48 }, (_, i) => pt(88 - i * 3.8, creamLine(88 - i * 3.8))), pt(-95, 40), pt(95, 40)];
  d.pen.fill(under, K.cream, 0.95);
  // The muzzle's tawny bridge and the warm cheek behind the eye.
  glaze(d, 70, -3.2, 15, 2.4, 0.04, K.tawny, 0.75);
  glaze(d, 44, -2, 7, 4, 0, K.tawny, 0.35);
  // The saddle over the shoulders and down the back, deepest at the withers.
  glaze(d, -14, -20, 40, 5, 0, K.saddle, 0.55);
  glaze(d, -6, -19, 13, 6, 0, K.dark, 0.3);
  // The round of the ribs lit, the haunch rolled into shade, the shoulder's blade.
  glaze(d, -12, -8, 26, 7, 0, K.light, 0.22);
  glaze(d, -62, 4, 12, 12, 0, K.deep, 0.18);
  glaze(d, 2, 2, 10, 11, -0.3, K.light, 0.18);
}

function eye(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const c = EYE;
  const rot = -0.22;
  const [rx, ry] = alarm ? [3, 2.1] : [2.9, 1.65];
  const ball = ellipseAt(c.x, c.y, rx, ry, rot, 20);
  pen.fill(ellipseAt(c.x - 0.3, c.y + 0.3, rx + 1, ry + 0.9, rot, 20), K.deep, 0.45);
  pen.fill(ball, K.eye, 1);
  pen.crescent(ball, pt(0.4, 0.5), () => pen.fill(ball, K.eyeDeep, 0.7));
  pen.dot(c.x + 0.3, c.y + 0.05, alarm ? 0.95 : 0.85, INK, 1);
  pen.dot(c.x + 0.75, c.y - 0.45, 0.38, PAPER_FILL, 1);
  pen.stroke(closed(ball), 0.55, d.ink, 1, false);
  // The dark line from the eye's front corner down towards the muzzle; the pale brow over it.
  const f = pt(c.x + Math.cos(rot) * rx, c.y + Math.sin(rot) * rx);
  pen.stroke([f, pt(f.x + 2.6, f.y + 1.4)], 0.6, K.dark, 0.85, false);
  glaze(d, c.x - 0.6, c.y - 2.8, 2.8, 0.9, -0.15, K.cream, 0.7);
  if (alarm) pen.hair(cub(pt(c.x - 3, c.y - 2.4), pt(c.x - 1, c.y - 3.6), pt(c.x + 1.6, c.y - 3.6), pt(c.x + 3, c.y - 2.6), 8), 0.55, d.ink, 0.8);
  else pen.hair(cub(pt(c.x - 2.6, c.y - 1.5), pt(c.x - 1, c.y - 2.2), pt(c.x + 1.4, c.y - 2.1), pt(c.x + 2.6, c.y - 1.2), 8), 0.45, d.ink, 0.6);
}

/** The big pointed ear standing off the crown: rusty back, pale fur inside, a dark tip; the far one behind it. */
function ear(d: Draw, far: boolean): void {
  const { pen } = d;
  const dx = far ? 4.2 : 0;
  const base0 = pt(artX(200 * COY_K) + dx, topAt(artX(200 * COY_K)) + 1.6);
  const base1 = pt(artX(262 * COY_K) + dx, topAt(artX(262 * COY_K)) + 1.6);
  const tip = pt(artX(246 * COY_K) + dx + 1.5, -36 + (far ? 1.5 : 0));
  const shape = [
    ...cub(base1, pt(base1.x + 0.6, base1.y - 6), pt(tip.x - 2.2, tip.y + 5), tip, 10),
    ...cub(tip, pt(tip.x + 1.6, tip.y + 4.6), pt(base0.x - 1, base0.y - 6.4), base0, 10).slice(1),
  ];
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, far ? mix(K.rust, K.deep, 0.45) : K.rust, 0.95);
  pen.clipped(shape, () => {
    glaze(d, tip.x, tip.y + 1.5, 2.4, 3.4, 0, K.dark, 0.8);
    glaze(d, (base0.x + base1.x) / 2, base0.y - 1, 6, 2.4, 0, K.base, 0.6);
    if (far) return;
    // The pale inside, seen past the ear's front edge, combed with pale hairs.
    const inner = [...cub(pt(base0.x - 3, base0.y - 1.4), pt(base0.x - 3.4, base0.y - 6), pt(tip.x + 0.8, tip.y + 7), pt(tip.x + 0.6, tip.y + 3), 8),
      ...cub(pt(tip.x + 0.6, tip.y + 3), pt(tip.x + 1.6, tip.y + 6), pt(base0.x - 0.4, base0.y - 6), base0, 8).slice(1)];
    pen.fill(inner, K.cream, 0.85);
    pen.crescent(inner, pt(-0.6, 0.3), () => pen.fill(inner, K.pale, 0.8));
    const rng = createRng(6611);
    for (let i = 0; i < 12; i++) {
      const u = 0.15 + rng() * 0.7;
      const p = pt(base0.x - 2 + (tip.x - base0.x + 2) * u, base0.y - 1 + (tip.y - base0.y + 1) * u);
      pen.hair([p, pt(p.x - 1.4 - rng(), p.y - 0.8 - rng())], 0.25, PAPER_FILL, 0.85);
    }
  });
  pen.stroke(shape, 0.75, d.ink, 0.9);
}

/** The muzzle: the black nose, the shut mouth curving back, the lip line, whisker spots and whiskers. */
function muzzle(d: Draw): void {
  const { pen } = d;
  const tip = artX(0);
  const nose = [pt(tip - 3.4, -2.8), pt(tip - 0.6, -2.6), pt(tip + 0.8, -0.8), pt(tip + 0.4, 1.4), pt(tip - 1.6, 1.8), pt(tip - 3.6, 0.6)];
  pen.fill(nose, K.nose, 1);
  pen.dot(tip - 1.2, -1.8, 0.45, mix(K.base, PAPER_FILL, 0.5), 0.8);
  pen.hair(closed(nose), 0.4, d.ink, 0.9);
  // The mouth, shut: a long line back from under the nose to the corner, a little upturned.
  pen.stroke(cub(pt(tip - 1.4, 2), pt(tip - 8, 3.4), pt(tip - 20, 3.6), pt(tip - 27, 2.4), 12), 0.6, d.ink, 0.9, false);
  pen.hair(cub(pt(tip - 27, 2.4), pt(tip - 28.2, 2), pt(tip - 28.8, 1.4), pt(tip - 29.2, 0.6), 4), 0.5, d.ink, 0.8);
  // The chin under it.
  pen.hair(cub(pt(tip - 4, 3.9), pt(tip - 10, 5), pt(tip - 18, 5.4), pt(tip - 24, 5.2), 8), 0.35, K.deep, 0.45);
  const rng = createRng(6621);
  for (let i = 0; i < 7; i++) {
    const root = pt(tip - 7 - rng() * 4, -0.6 + i * 0.4);
    pen.dot(root.x, root.y, 0.25, K.dark, 0.7);
    const ang = -0.35 + i * 0.1 + (rng() - 0.5) * 0.08;
    const len = 9 + rng() * 5;
    const end = pt(root.x + Math.cos(ang) * len, root.y + Math.sin(ang) * len);
    pen.hair(cub(root, pt(root.x + len * 0.4, root.y + Math.sin(ang) * len * 0.3), pt(end.x - 1.4, end.y - 0.4), end, 8), 0.2, i % 3 === 0 ? K.light : K.dark, 0.7);
  }
}

type BodyPose = 'calm' | 'alarm';

function drawBody(d: Draw, pose: BodyPose): void {
  const { pen } = d;
  ear(d, true);
  const shape = bodyShape();
  const lie = (p: Pt): number => Math.PI - 0.04 + Math.max(-0.5, Math.min(0.7, p.y / 30)) + (p.x > 40 ? -0.08 : 0);
  paintFur(d, PELT, {
    shape, n: 3200, len: 3, seed: 6601, tuft: 1.6, line: 1.1, dir: lie,
    wet: () => coatWash(d),
    over: () => clumps(d, shape, lie, 160, 6603, 3.4, K.dark, K.light, (p) => 0.15 + 0.6 * Math.max(0, 1 - (p.y - topAt(p.x)) / 10)),
  });
  // The ruff at the throat, the line between the tawny flank and the cream belly.
  pen.hair(Array.from({ length: 30 }, (_, i) => pt(40 - i * 3.6, creamLine(40 - i * 3.6) - 0.3)), 0.35, K.deep, 0.3);
  muzzle(d);
  eye(d, pose === 'alarm');
  ear(d, false);
}

export const COYOTE_BODY: SpriteArt<BodyPose> = { frame: 196, res: 7, poses: ['calm', 'alarm'], draw: drawBody };

// ---------------------------------------------------------------- the legs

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

const LEG_PELT: Pelt = { base: K.tawny, deep: K.deep, light: K.light, hair: (_p, r) => (r < 0.12 ? K.saddle : r < 0.6 ? K.tawny : r < 0.85 ? K.base : K.cream) };

/** A neat dog's paw side on, toes pointing along `dir` from `heel`: knuckled toes, dark claws, a dark pad under it. */
function paw(d: Draw, heel: Pt, dir: number): void {
  const { pen } = d;
  const [c, s] = [Math.cos(dir), Math.sin(dir)];
  const at = (u: number, v: number): Pt => pt(heel.x + c * u - s * v, heel.y + s * u + c * v);
  const shape = [at(-1.2, -1.8), at(2, -2.6), at(5.4, -2.2), at(7.8, -0.6), at(8.2, 1.2), at(6.4, 2.3), at(1, 2.4), at(-1.6, 1.4)];
  pen.fill(shape.map((q) => pt(q.x + 0.4, q.y + 1.2)), INK, 0.25);
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, mix(K.tawny, K.cream, 0.25), 0.95);
  pen.clipped(shape, () => {
    glaze(d, at(3, -1.2).x, at(3, -1.2).y, 3.2, 1.2, dir, K.light, 0.6);
    pen.fill([at(-2, 1.4), at(8, 1.2), at(8, 3), at(-2, 3)], K.deep, 0.55);
  });
  // The pad under the toes, the toes' knuckles, the claws.
  pen.fill(ellipseAt(at(4.6, 2.1).x, at(4.6, 2.1).y, 2.2, 0.7, dir, 12), K.dark, 0.9);
  for (const u of [3.8, 6]) pen.hair([at(u, -2.2), at(u + 0.4, 0.4)], 0.3, d.ink, 0.6);
  for (const v of [-0.6, 0.8]) pen.hair([at(7.6, v), at(9.2, v + 0.9)], 0.5, K.dark, 0.95);
  pen.stroke(closed(shape), 0.55, d.ink, 0.95, false);
}

/** A spine through `knots` (smoothed), and the width at each knot: one limb, one outline, so it reads as one leg and not a stack of parts. */
function limb(knots: readonly Pt[], widths: readonly number[]): { spine: Pt[]; shape: Pt[] } {
  const spine: Pt[] = [];
  for (let i = 0; i + 1 < knots.length; i++) {
    const [p0, p1] = [knots[i]!, knots[i + 1]!];
    const [a, b] = [knots[Math.max(0, i - 1)]!, knots[Math.min(knots.length - 1, i + 2)]!];
    const c0 = pt(p0.x + (p1.x - a.x) / 6, p0.y + (p1.y - a.y) / 6);
    const c1 = pt(p1.x - (b.x - p0.x) / 6, p1.y - (b.y - p0.y) / 6);
    spine.push(...cub(p0, c0, c1, p1, 10).slice(i === 0 ? 0 : 1));
  }
  const seg = knots.length - 1;
  const w = (u: number): number => {
    const f = Math.min(seg - 1e-9, u * seg);
    const i = Math.floor(f);
    const k = f - i;
    return widths[i]! + (widths[i + 1]! - widths[i]!) * (k * k * (3 - 2 * k));
  };
  return { spine, shape: ribbon(spine, w).shape };
}

/** The leg's coat: grizzled as the body at the top, tawny down the leg, paler at the foot. */
const legHair = (top: number) => (p: Pt, r: number): string =>
  p.y < top ? flank(r) : r < 0.12 ? K.saddle : r < 0.6 ? K.tawny : r < 0.86 ? K.base : K.cream;

/** The foreleg from the shoulder: the upper arm back to the elbow under the chest, the straight forearm with the dark line down its front, the wrist, the paw. */
function drawFore(d: Draw, folded: boolean): void {
  const foot = GROUND_Y - JOINTS.foreNear.y;
  const knots = [pt(1.5, -9), pt(-1.2, 4), pt(-3.4, 12.5), pt(-2.2, 24), pt(-1, foot - 8), pt(0.4, foot - 4), pt(1.8, foot - 1.8)];
  const { spine, shape } = limb(knots, [16, 12.5, 8.8, 6.8, 5, 4.6, 4.4]);
  paw(d, pt(1.4, foot - 1.6), folded ? 0.9 : -0.05);
  paintFur(d, { ...LEG_PELT, hair: legHair(4) }, {
    shape, n: 420, len: 1.9, seed: 6631, tuft: 0.8, line: 0.6, dir: (p) => Math.PI / 2 + (p.y < 12 ? 0.3 : 0),
    wet: () => {
      glaze(d, 0, -2, 7, 8, 0, K.base, 0.6);
      // The dark line down the front of the foreleg, elbow to wrist.
      d.pen.hair(spine.filter((p) => p.y > 15 && p.y < foot - 9).map((p) => pt(p.x + 2.2, p.y)), 1.2, K.saddle, 0.7);
      // The elbow's point, in shade behind.
      glaze(d, -6, 13, 2.5, 3.5, 0, K.deep, 0.35);
    },
  });
  fadeRoot(d.pen.ctx, -9, -1);
}

/**
 * The hind leg from the hip: the big haunch, the stifle forward, the long
 * shank back down to the hock, the near-upright cannon, the paw. Trailing,
 * it all lies straight out along +y, the paw last.
 */
function drawHind(d: Draw, trail: boolean): void {
  const { pen } = d;
  const foot = GROUND_Y - JOINTS.hindNear.y;
  const knots = trail
    ? [pt(0, -8), pt(1.4, 8), pt(2.4, 18), pt(0.6, 30), pt(-1.6, foot - 6), pt(-2.6, foot - 2.5)]
    : [pt(0, -8), pt(3.4, 6), pt(4.6, 15), pt(-1.2, 24), pt(-6.6, 32), pt(-4.4, foot - 3)];
  const { shape } = limb(knots, [23, 19, 11, 8, 5.4, 4.6]);
  paw(d, pt(knots[5]!.x - 0.4, knots[5]!.y + 1.3), trail ? Math.PI / 2 - 0.2 : -0.05);
  paintFur(d, { ...PELT, hair: (p, r) => (p.y < 4 ? (r < 0.3 ? K.dark : r < 0.62 ? K.saddle : r < 0.9 ? K.base : K.light) : legHair(4)(p, r)) }, {
    shape, n: 620, len: 2.1, seed: 6643, tuft: 0.9, line: 0.6, dir: (p) => Math.PI / 2 + (p.y < 16 ? 0.45 : 0.2),
    wet: () => {
      glaze(d, 2, 0, 10, 11, -0.3, K.base, 0.6);
      glaze(d, 4, 10, 6, 6, -0.3, K.tawny, 0.5);
    },
  });
  // The haunch's round: lit on top, shaded behind and under; the hock's point.
  pen.clipped(shape, () => {
    glaze(d, 3, -2, 6, 5, -0.3, K.light, 0.3);
    glaze(d, -6, 8, 5, 9, 0.2, K.deep, 0.3);
  });
  if (!trail) glaze(d, knots[4]!.x - 1.5, knots[4]!.y, 1.6, 2.2, 0, K.deep, 0.4);
  fadeRoot(d.pen.ctx, -9, -1);
}

type LegPose = 'fore' | 'foreFold' | 'hind' | 'trail';
function drawLeg(d: Draw, pose: LegPose): void {
  if (pose === 'fore' || pose === 'foreFold') drawFore(d, pose === 'foreFold');
  else drawHind(d, pose === 'trail');
}
export const COYOTE_LEG: SpriteArt<LegPose> = { frame: 140, res: 7, poses: ['fore', 'foreFold', 'hind', 'trail'], draw: drawLeg };
