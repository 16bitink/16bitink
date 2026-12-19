import { createRng } from '../../../src/logic/rng';
import { paintFur, type Pelt } from '../../../src/art/chapters/barrensCrittersBeast';
import { blackHair, FOX, redHair, whiteHair } from '../../../src/art/chapters/barrensFoxArtFur';
import { ellipseAt, hairs } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { FOX_K, FOX_LEN, foxBottom, foxTop } from './story';

/**
 * The red fox side on, facing +x: the game's top-down Red Fox (chapter 2's
 * boss, chapters/barrensFoxArt*.ts, its paint box FOX and its hair colours)
 * walked round to the camera: a long narrow muzzle with a glossy black
 * nose, the white upper lip, cheek and chin, the dark "tear" line from the
 * eye down the muzzle, a slanted amber eye with a slit pupil, big pointed
 * ears with black backs and white fur along their front edges; the coat
 * rich red-orange, grizzled darker down the back, golden at the shoulder
 * and haunch, the throat and chest white, the belly cream. The legs are
 * their own sprites (black stockings, neat dark paws), hinged at the
 * shoulder and hip; the brush is drawn in code (foxDraw.ts). The mouth
 * stays shut. The outline is story.ts's, so the lump is its shape.
 *
 * Art units; PER_ART world units to one; the body's origin at BODY_A along the axis.
 */
export const PER_ART = 5 * FOX_K;
export const BODY_A = 363 * FOX_K;

/** An axis place `a` (world units from the nose) as an art x about the sprite's origin. */
export const artX = (a: number): number => (BODY_A - a) / PER_ART;
const topAt = (x: number): number => -foxTop(BODY_A - x * PER_ART) / PER_ART;
const bottomAt = (x: number): number => foxBottom(BODY_A - x * PER_ART) / PER_ART;

/** The leg joints, along the axis (world units) and below it (art units). */
export const JOINTS = {
  foreNear: { a: 300 * FOX_K, y: 13 },
  foreFar: { a: 286 * FOX_K, y: 12 },
  hindNear: { a: 600 * FOX_K, y: 4 },
  hindFar: { a: 582 * FOX_K, y: 3 },
} as const;

const NOSE = artX(0);
export const EYE = pt(artX(100 * FOX_K), -5.2);

/** The outline along story.ts's curves, nose to rump and back along the belly. */
function bodyShape(): Pt[] {
  const n = 80;
  const at = (i: number): number => 1 + ((FOX_LEN - 2) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -foxTop(at(i)) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), foxBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

/**
 * How white the coat is at p, 0 .. 1: the upper lip and cheek below a line
 * from the nose under the eye to the jaw's angle, then the throat and chest
 * down the front, the belly cream.
 */
function whiteLine(x: number): number {
  const K: readonly (readonly [number, number])[] = [[NOSE, 1.2], [62, 0.6], [54, -1.2], [46, -1.6], [38, 0.6], [32, 4]];
  if (x >= K[0]![0]) return K[0]![1];
  for (let i = 1; i < K.length; i++) {
    const [x1, y1] = K[i]!;
    const [x0, y0] = K[i - 1]!;
    if (x >= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  // Down the throat and chest: a band along the underside, deep in front, narrowing to the belly.
  const deep = x > 14 ? 10 : x > -8 ? 10 - ((14 - x) / 22) * 6 : x > -36 ? 4 - ((-8 - x) / 28) * 2 : 1.4;
  return bottomAt(x) - deep;
}
function whiteAt(p: Pt): number {
  const line = whiteLine(p.x);
  if (p.y > line + 1.2) return p.x < -8 ? 0.7 : 1;
  return p.y > line ? 0.5 : 0;
}

const hair = (p: Pt, r: number): string => {
  const w = whiteAt(p);
  if (w >= 1) return whiteHair(r);
  if (w >= 0.7) return r < 0.4 ? FOX.cream : r < 0.8 ? '#efe2c6' : FOX.whiteDeep;
  if (w > 0) return r < 0.5 ? FOX.cream : FOX.light;
  const top = topAt(p.x);
  // Grizzled down the back, golden low on the flank above the pale belly.
  if (p.y < top + 3.2 && p.x < 34) return redHair(r, 0.3);
  if (p.y > whiteLine(p.x) - 4) return r < 0.4 ? FOX.light : r < 0.75 ? FOX.base : FOX.cream;
  return redHair(r, 0.06);
};
const PELT: Pelt = { base: FOX.base, deep: FOX.deep, light: FOX.light, hair };

/** The washes under the hairs: the darker back, the red flank, golden lights, the white muzzle, throat and chest. */
function coatWash(d: Draw): void {
  const { ctx } = d.pen;
  const g = ctx.createLinearGradient(0, -20, 0, 22);
  g.addColorStop(0, '#7a3418');
  g.addColorStop(0.18, FOX.rich);
  g.addColorStop(0.42, FOX.base);
  g.addColorStop(0.72, '#dc8a48');
  g.addColorStop(1, FOX.light);
  ctx.fillStyle = g;
  ctx.fillRect(-80, -40, 160, 80);
  const under = [...Array.from({ length: 90 }, (_, i) => pt(NOSE + 2 - i * 1.7, whiteLine(NOSE + 2 - i * 1.7))), pt(-80, 40), pt(80, 40)];
  d.pen.fill(under, FOX.white, 0.95);
  // Golden light on the shoulder and the haunch, the saddle grizzled darker.
  glaze(ctx, 14, -6, 12, 8, 0.2, FOX.light, 0.42);
  glaze(ctx, -46, -6, 13, 9, -0.2, FOX.light, 0.38);
  glaze(ctx, -14, -15, 34, 3.4, 0, FOX.grizzle, 0.4);
  glaze(ctx, 30, -12, 10, 3, 0, FOX.rich, 0.5);
  // The far side of the belly in shade, under the white.
  glaze(ctx, -16, 18, 30, 3, 0, FOX.whiteDeep, 0.35);
}

function eye(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = EYE;
  const [rx, ry] = alarm ? [2.9, 2.3] : [2.8, 1.6];
  const rot = -0.22;
  // The dark eyeliner round it, drawn out at the front corner.
  pen.fill(ellipseAt(c.x, c.y, rx + 0.9, ry + 0.8, rot, 22), FOX.black, 0.9);
  pen.fill([pt(c.x + rx + 0.3, c.y - 0.8), pt(c.x + rx + 2.4, c.y + 0.2), pt(c.x + rx, c.y + 0.6)], FOX.black, 0.9);
  if (alarm) pen.fill(ellipseAt(c.x, c.y, rx + 0.4, ry + 0.4, rot, 22), PAPER_FILL, 0.95);
  const ball = ellipseAt(c.x, c.y, rx, ry, rot, 22);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.4, c.y - 0.4, 0.2, c.x, c.y, rx);
    g.addColorStop(0, '#f6c55a');
    g.addColorStop(0.6, FOX.eye);
    g.addColorStop(1, FOX.eyeDeep);
    ctx.fillStyle = g;
    ctx.fillRect(c.x - rx, c.y - ry, rx * 2, ry * 2);
    // The slit pupil, wider when alarmed.
    pen.fill(ellipseAt(c.x + 0.2, c.y, alarm ? 0.95 : 0.5, ry * 0.95, 0, 14), '#0c0806', 1);
  });
  pen.stroke(closed(ball), 0.5, d.ink, 0.9, false);
  pen.dot(c.x - 0.5, c.y - 0.7, alarm ? 0.6 : 0.45, PAPER_FILL, 1);
  if (alarm) pen.hair(cub(pt(c.x - 3.2, c.y - 3.4), pt(c.x - 1.2, c.y - 5), pt(c.x + 1.6, c.y - 5), pt(c.x + 3.4, c.y - 3.6), 8), 0.6, d.ink, 0.75);
}

/** One ear: a tall point, black on its back, red at its root, white fur along its front edge; the far one darker, peeking past it. */
function ear(d: Draw, far: boolean, alarm: boolean): void {
  const { pen } = d;
  const lean = alarm ? 0.8 : 0;
  const [b0, b1] = far ? [pt(45.6, -12.4), pt(37.6, -13.6)] : [pt(43.6, -13.2), pt(34.6, -13.4)];
  const tip = far ? pt(41.6 + lean, -31.2) : pt(38 + lean, -33.6);
  const front = cub(b0, pt(b0.x + 0.6, b0.y - 7), pt(tip.x + 2.4, tip.y + 6), tip, 10);
  const back = cub(tip, pt(tip.x - 2.2, tip.y + 7), pt(b1.x - 1.2, b1.y - 6), b1, 10);
  const shape = [...front, ...back.slice(1)];
  if (far) {
    pen.fill(shape, FOX.black, 0.95);
    pen.fill(front.map((p) => pt(p.x - 0.6, p.y + 0.3)), FOX.blackSoft, 0.6);
    return;
  }
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    const g = d.pen.ctx.createLinearGradient(0, b0.y + 2, 0, tip.y);
    g.addColorStop(0, FOX.base);
    g.addColorStop(0.3, FOX.rich);
    g.addColorStop(0.5, FOX.black);
    g.addColorStop(1, FOX.black);
    d.pen.ctx.fillStyle = g;
    d.pen.ctx.fillRect(b1.x - 4, tip.y - 2, b0.x - b1.x + 8, b0.y - tip.y + 6);
    glaze(d.pen.ctx, tip.x - 0.6, tip.y + 8, 1.4, 6, 0.1, FOX.blackSoft, 0.6);
  });
  hairs(d, shape, { dir: () => -Math.PI / 2 - 0.1, color: (p, r) => (p.y > b0.y - 5 ? redHair(r) : blackHair(r)) }, 90, 9611, 1.4, 0.3);
  // The white fur along the front edge, tufting out.
  const rng = createRng(9613);
  for (let i = 1; i < front.length - 2; i++) {
    const p = front[i]!;
    for (let k = 0; k < 3; k++) {
      const l = 1.2 + rng() * 1.6;
      const a = -Math.PI + 0.4 + rng() * 0.5;
      pen.hair([pt(p.x - 0.6, p.y + 0.2), pt(p.x - 0.6 + Math.cos(a) * l, p.y + Math.sin(a) * l * 0.5 + 0.4)], 0.3, k % 2 ? FOX.white : FOX.cream, 0.9);
    }
  }
  pen.hair(front.slice(1, -2).map((p) => pt(p.x - 0.9, p.y + 0.2)), 0.9, FOX.white, 0.8);
  pen.stroke(shape, 0.7, d.ink, 0.95, false);
}

/** The muzzle: the black nose, the shut mouth, the tear line, the whisker spots and dark whiskers. */
function muzzle(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const n = NOSE;
  // The tear line from the eye's front corner down the side of the muzzle.
  const tear = cub(pt(EYE.x + 3, EYE.y + 1.2), pt(EYE.x + 6, EYE.y + 3.2), pt(EYE.x + 9.6, EYE.y + 4.6), pt(EYE.x + 13, EYE.y + 5.4), 8);
  pen.hair(tear, 1.1, FOX.blackSoft, 0.6);
  pen.hair(tear.map((p) => pt(p.x, p.y + 0.3)), 0.5, FOX.black, 0.5);
  // The nose: a glossy black pad at the very tip.
  const nose = ellipseAt(n - 1.4, -0.4, 2.4, 2, 0.1, 18);
  pen.fill(nose, FOX.nose, 1);
  pen.clipped(nose, () => glaze(ctx, n - 1.4, -1.4, 1.2, 0.6, 0, '#8a8682', 0.8));
  pen.stroke(closed(nose), 0.4, d.ink, 0.9, false);
  // The mouth, shut: a dark lip line back under the muzzle, turning up a touch at its corner.
  pen.stroke(cub(pt(n - 2.4, 1.6), pt(n - 6, 2.6), pt(n - 13, 3.2), pt(n - 18.4, 2.4), 10), 0.6, FOX.black, 0.9, false);
  for (const [x, y] of [[n - 7, 0.4], [n - 8.4, 1], [n - 6, 1.1], [n - 9.6, 0.3]] as const) pen.dot(x, y, 0.3, FOX.black, 0.6);
  const rng = createRng(9621);
  for (let i = 0; i < 8; i++) {
    const root = pt(n - 6.6 - rng() * 3, -0.2 + i * 0.3);
    const ang = -0.5 + i * 0.14 + (rng() - 0.5) * 0.1;
    const len = 9 + rng() * 6;
    const end = pt(root.x + Math.cos(ang) * len, root.y + Math.sin(ang) * len);
    pen.hair(cub(root, pt(root.x + len * 0.4, root.y + Math.sin(ang) * len * 0.25), pt(end.x - 1.6, end.y - 0.4), end, 8), 0.22, FOX.black, 0.8);
  }
}

type BodyPose = 'calm' | 'alarm';

function drawBody(d: Draw, pose: BodyPose): void {
  const alarm = pose === 'alarm';
  ear(d, true, alarm);
  const shape = bodyShape();
  paintFur(d, PELT, {
    shape, n: 2600, len: 2.8, seed: 9601, tuft: 1.8, line: 1.1,
    dir: (p) => (p.x > 30 ? Math.PI + (p.y - 1) * 0.03 : Math.PI - 0.05 + Math.max(-0.6, Math.min(0.8, p.y / 26))),
    wet: () => coatWash(d),
  });
  const { pen } = d;
  // The cheek ruff: white fur flaring back over the jaw's angle, and the soft line where the white meets the red.
  const rng = createRng(9631);
  for (let i = 0; i < 40; i++) {
    const x = 30 + rng() * 14;
    const y = whiteLine(x) + rng() * 3;
    pen.hair([pt(x, y), pt(x - 2.4 - rng() * 2, y + 0.6 + rng() * 1.6)], 0.4, rng() < 0.7 ? FOX.white : FOX.cream, 0.9);
  }
  pen.hair(Array.from({ length: 22 }, (_, i) => pt(NOSE - 4 - i * 2.2, whiteLine(NOSE - 4 - i * 2.2) - 0.2)), 0.35, FOX.deep, 0.3);
  // The shoulder blade and haunch rising under the coat.
  pen.hair(cub(pt(18, -12), pt(14, -6), pt(12, 2), pt(14, 8), 8), 0.45, d.ink, 0.25);
  pen.hair(cub(pt(-36, -14), pt(-44, -12), pt(-52, -6), pt(-55, 2), 8), 0.45, d.ink, 0.25);
  ear(d, false, alarm);
  muzzle(d);
  eye(d, alarm);
}

export const FOX_BODY: SpriteArt<BodyPose> = { frame: 170, res: 7, poses: ['calm', 'alarm'], draw: drawBody };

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

/** A neat dark paw along `dir` from `at`: rounded, a sheen on the knuckles, the toes nicked in. */
function paw(d: Draw, at: Pt, dir: number): void {
  const { pen } = d;
  const s = ellipseAt(at.x + Math.cos(dir) * 1.6, at.y + Math.sin(dir) * 1.6, 3.6, 2.1, dir, 18);
  pen.fill(s, FOX.black, 1);
  pen.clipped(s, () => glaze(pen.ctx, at.x + Math.cos(dir) * 1.6 - 0.4, at.y - 0.8, 1.8, 0.8, dir, '#6a5a52', 0.6));
  for (const o of [-0.6, 0.6]) {
    const b = pt(at.x + Math.cos(dir) * (3.6 + o), at.y + Math.sin(dir) * (3.6 + o) + 1.2);
    pen.hair([b, pt(b.x - Math.sin(dir) * 0.2, b.y - 1)], 0.25, '#8a7a70', 0.8);
  }
  pen.stroke(closed(s), 0.5, d.ink, 0.9, false);
}

/** How a leg's coat runs: red at the top into the black stocking from `blackFrom` down. */
const LEG_PELT = (blackFrom: number): Pelt => ({
  base: FOX.base, deep: FOX.deep, light: FOX.light,
  hair: (p, r) => (p.y > blackFrom ? blackHair(r) : p.y > blackFrom - 4 ? (r < 0.5 ? FOX.grizzle : FOX.rich) : redHair(r, 0.04)),
});
const legWash = (d: Draw, blackFrom: number): void => {
  const { ctx } = d.pen;
  const g = ctx.createLinearGradient(0, blackFrom - 6, 0, blackFrom + 4);
  g.addColorStop(0, FOX.base);
  g.addColorStop(1, FOX.black);
  ctx.fillStyle = g;
  ctx.fillRect(-30, -20, 60, 90);
};

/** The fore leg from the shoulder, hanging along +y: a furred upper arm into the chest, black from the elbow down, a slim wrist, the paw. */
function drawFore(d: Draw): void {
  const spine = cub(pt(0, -10), pt(-1.4, 6), pt(0.8, 24), pt(1.2, 43), 16);
  const shape = ribbon(spine, (u) => (u < 0.3 ? 11 - 12 * u : 7.4 - 4.6 * ((u - 0.3) / 0.7) ** 0.8)).shape;
  paintFur(d, LEG_PELT(9), { shape, n: 300, len: 1.6, seed: 9641, tuft: 0.8, line: 0.75, dir: () => Math.PI / 2 + 0.1, wet: () => legWash(d, 9) });
  // The elbow's point and the dewclaw's tuft at the back of the wrist.
  d.pen.hair(cub(pt(-3.6, 7), pt(-4.4, 9), pt(-4, 11), pt(-3.2, 12.4), 6), 0.4, FOX.blackSoft, 0.6);
  paw(d, pt(1.6, 44.4), 0.05);
  fadeRoot(d.pen.ctx, -10, 2);
}

/** The hind leg from the hip: the thigh tapering into the coat, the gaskin back to the hock, black from the hock to the paw. */
function drawHind(d: Draw): void {
  const thigh = ribbon(cub(pt(-1, -12), pt(1, -2), pt(5, 7), pt(4, 15), 14), (u) => 22 - 11 * u).shape;
  const shank = ribbon(cub(pt(4, 13), pt(3, 21), pt(-4, 27), pt(-6, 31), 12), (u) => 9.6 - 4.4 * u).shape;
  const foot = ribbon(cub(pt(-6, 30), pt(-5.8, 36), pt(-5, 42), pt(-4.6, 48), 10), (u) => 4.8 - 1 * u).shape;
  paintFur(d, LEG_PELT(33), { shape: foot, n: 120, len: 1.4, seed: 9651, tuft: 0.6, line: 0.75, dir: () => Math.PI / 2, wet: () => legWash(d, 33) });
  paintFur(d, LEG_PELT(27), { shape: shank, n: 200, len: 1.6, seed: 9652, tuft: 0.8, line: 0.75, dir: () => Math.PI / 2 + 0.5, wet: () => legWash(d, 27) });
  paintFur(d, LEG_PELT(99), {
    shape: thigh, n: 520, len: 2.2, seed: 9653, tuft: 1.2, line: 0.75, dir: (p) => Math.PI / 2 + 0.55 - 0.03 * p.x,
    wet: () => {
      glaze(d.pen.ctx, 2, -2, 8, 7, 0, FOX.light, 0.5);
      glaze(d.pen.ctx, -3, 10, 6, 5, 0, FOX.cream, 0.35);
    },
  });
  paw(d, pt(-4.2, 49.2), 0.1);
  fadeRoot(d.pen.ctx, -12, 0);
}

/** The hind leg stretched out straight from the hip (along +y), as it trails into the snake's mouth. */
function drawHindTrail(d: Draw): void {
  const leg = ribbon(cub(pt(0, -10), pt(2, 6), pt(0.8, 26), pt(0.4, 46), 14), (u) => 15 - 10.5 * u ** 0.6).shape;
  paintFur(d, LEG_PELT(30), { shape: leg, n: 420, len: 1.8, seed: 9661, tuft: 1, line: 0.85, dir: () => Math.PI / 2, wet: () => legWash(d, 30) });
  paw(d, pt(0.4, 47.4), Math.PI / 2);
  fadeRoot(d.pen.ctx, -10, -2);
}

type LegPose = 'fore' | 'hind' | 'trail';
const drawLeg = (d: Draw, pose: LegPose): void => (pose === 'fore' ? drawFore(d) : pose === 'hind' ? drawHind(d) : drawHindTrail(d));
export const FOX_LEG: SpriteArt<LegPose> = { frame: 120, res: 7, poses: ['fore', 'hind', 'trail'], draw: drawLeg };

/** The ground the legs stand on, art units below the axis, and how long the hanging legs reach to it. */
export const FORE_REACH = 46;
export const HIND_REACH = 50;
