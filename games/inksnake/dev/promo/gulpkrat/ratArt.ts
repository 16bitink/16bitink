import { createRng } from '../../../src/logic/rng';
import { paintFur, type Pelt } from '../../../src/art/chapters/barrensCrittersBeast';
import { KRAT } from '../../../src/art/chapters/dunesCrittersRatParts';
import { ellipseAt, hairs } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { HIP_A, RAT_K, RAT_LEN, ratBottom, ratTop } from './story';

/**
 * The kangaroo rat side on, facing +x: the game's top-down kangaroo rat
 * (chapters/dunesCrittersRat.ts, its paint box KRAT) walked round to the
 * camera: a big round head with a huge dark eye (a catchlight, a white
 * spot over it), a small round ear, a neat snout with a pink nose, dark
 * marks at the whiskers' roots and long whiskers; a buff-orange coat finely
 * ticked dark along the back, a white belly and the white stripe slanting
 * across the hip; tiny forepaws under the chin, and huge hind feet, white
 * on top, with long toes. The mouth stays shut. The outline is story.ts's,
 * so the lump in the snake is its shape.
 *
 * Art units; PER_ART world units to one. The body and head are one sprite
 * (origin at BODY_A along the axis); the legs are their own, hinged at the
 * shoulder and hip, so they can kick.
 */
export const PER_ART = 5 * RAT_K;
export const BODY_A = 320 * RAT_K;
export const R = KRAT;
/** The cream the buff flank fades to above the white belly. */
const CREAM = '#e8cfa2';
/** The back's darkest wash, a shade under the game's back colour. */
const BACK_DARK = '#5f4429';

/** An axis place `a` (world units from the nose) as an art x about the sprite's origin. */
export const artX = (a: number): number => (BODY_A - a) / PER_ART;

/** The leg joints, along the axis (world units) and below it (art units). */
export const JOINTS = {
  foreNear: { a: 218 * RAT_K, y: 12 },
  foreFar: { a: 204 * RAT_K, y: 11 },
  hindNear: { a: HIP_A, y: 9 },
  hindFar: { a: HIP_A - 20 * RAT_K, y: 8 },
} as const;

export const EYE = pt(artX(100 * RAT_K), -7);
const EYE_R = 5.6;
const EAR = pt(artX(200 * RAT_K), -23.5);

/** The outline along story.ts's curves, nose to rump and back along the belly. */
function bodyShape(): Pt[] {
  const n = 72;
  const at = (i: number): number => 1 + ((RAT_LEN - 2) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -ratTop(at(i)) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), ratBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

/** Where the white underside begins, art y at art x: up under the eye on the head, low along the belly. */
const BELLY: readonly (readonly [number, number])[] = [[66, 1.4], [56, 2.6], [44, 4.2], [32, 6.4], [22, 9.4], [10, 13], [-10, 15.6], [-28, 16.4], [-45, 12], [-60, 5]];
function bellyLine(x: number): number {
  for (let i = 1; i < BELLY.length; i++) {
    const [x1, y1] = BELLY[i]!;
    const [x0, y0] = BELLY[i - 1]!;
    if (x >= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return BELLY[BELLY.length - 1]![1];
}

/** The white stripe across the hip: from the belly up and back towards the tail's root. */
const HIP_STRIPE = { a: pt(-23, 17.5), b: pt(-53, -3), half: 2.4 } as const;
function onHipStripe(p: Pt): boolean {
  const { a, b, half } = HIP_STRIPE;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const s = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - (a.x + dx * s), p.y - (a.y + dy * s)) < half * (1 - 0.35 * s);
}

/** The hip stripe as a painted ribbon. */
function hipStripe(): Pt[] {
  const { a, b, half } = HIP_STRIPE;
  return ribbon([a, pt((a.x + b.x) / 2 - 1, (a.y + b.y) / 2 + 1), b], (u) => 2 * half * (1 - 0.35 * u)).shape;
}

/** How white the coat is at p, 0 .. 1: the belly, the hip stripe, the spot over the eye and the one behind the ear. */
function whiteAt(p: Pt): number {
  if (p.y > bellyLine(p.x) + 1.2) return 1;
  if (p.y > bellyLine(p.x)) return 0.6;
  if (onHipStripe(p)) return 1;
  if (Math.hypot((p.x - EYE.x - 0.6) / 2.6, (p.y - EYE.y + 9.4) / 1.6) < 1) return 1;
  if (Math.hypot((p.x - EAR.x + 4.6) / 2, (p.y - EAR.y - 4.6) / 2.4) < 1) return 0.9;
  return 0;
}

const hair = (p: Pt, r: number): string => {
  const w = whiteAt(p);
  if (w >= 1) return r < 0.75 ? R.white : R.pale;
  if (w > 0) return r < 0.5 ? R.pale : CREAM;
  // Ticked dark down the back, buff on the flank, fading to cream just above the white belly.
  if (p.y < -16) return r < 0.38 ? R.tick : r < 0.78 ? R.back : R.fur;
  if (p.y < -6) return r < 0.16 ? R.tick : r < 0.46 ? R.back : r < 0.86 ? R.fur : R.warm;
  if (bellyLine(p.x) - p.y < 6) return r < 0.08 ? R.back : r < 0.4 ? R.warm : r < 0.75 ? CREAM : R.pale;
  return r < 0.08 ? R.tick : r < 0.2 ? R.back : r < 0.58 ? R.fur : r < 0.88 ? R.warm : CREAM;
};
const PELT: Pelt = { base: R.fur, deep: R.deep, light: R.pale, hair };

/** The washes under the hairs: the dark ticked back, the buff flank, the white underside and markings painted in. */
function coatWash(d: Draw, shape: readonly Pt[]): void {
  const { ctx } = d.pen;
  // Dark along the spine, buff down the flank, cream towards the belly: a round body, not a flat blob.
  const g = ctx.createLinearGradient(0, -30, 0, 18);
  g.addColorStop(0, BACK_DARK);
  g.addColorStop(0.2, R.back);
  g.addColorStop(0.45, R.fur);
  g.addColorStop(0.72, '#ddb47c');
  g.addColorStop(1, CREAM);
  ctx.fillStyle = g;
  ctx.fillRect(-80, -40, 160, 80);
  // The underside and the markings, white.
  const under = [...Array.from({ length: 34 }, (_, i) => pt(70 - i * 4.2, bellyLine(70 - i * 4.2))), pt(-72, 40), pt(72, 40)];
  d.pen.fill(under, R.white, 0.95);
  d.pen.fill(hipStripe(), R.white, 0.95);
  d.pen.fill(ellipseAt(EYE.x + 0.6, EYE.y - 9.4, 2.8, 1.6, -0.1, 18), R.white, 0.95);
  d.pen.fill(ellipseAt(EAR.x - 4.6, EAR.y + 4.6, 2, 2.4, 0.3, 18), R.white, 0.85);
  // The haunch rounded in light and shade; the big head's dome lit.
  // The back's sheen along the spine and the flank's soft roll into shade above the belly.
  glaze(ctx, 4, -21, 44, 4, 0, R.pale, 0.16);
  glaze(ctx, 6, 9, 46, 4.5, 0, R.deep, 0.16);
  glaze(ctx, 38, -14, 14, 6, 0, R.pale, 0.28);
  glaze(ctx, -4, 22, 44, 3.6, 0, '#a99a7e', 0.3);
  void shape;
}

function eye(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = alarm ? EYE_R * 1.08 : EYE_R;
  const c = EYE;
  // A kangaroo rat's eye bulges big and dark out of the side of its head.
  pen.fill(ellipseAt(c.x - 0.2, c.y + 0.3, r * 1.32, r * 1.22, 0, 26), R.deep, 0.5);
  const ball = ellipseAt(c.x, c.y, r * 1.04, r, 0, 28);
  pen.fill(ball, '#100b08', 1);
  pen.clipped(ball, () => {
    glaze(ctx, c.x - r * 0.2, c.y + r * 0.45, r * 0.9, r * 0.5, 0, '#5a3a24', 0.7);
    if (!alarm) pen.fill([pt(c.x - 6, c.y - 6), pt(c.x + 6, c.y - 6), pt(c.x + 6, c.y - r * 0.55), pt(c.x - 6, c.y - r * 0.7)], R.deep, 1);
  });
  pen.dot(c.x + r * 0.34, c.y - r * (alarm ? 0.36 : 0.08), r * 0.26, PAPER_FILL, 1);
  pen.dot(c.x - r * 0.36, c.y + r * 0.42, r * 0.1, PAPER_FILL, 0.6);
  pen.stroke(closed(ball), 0.6, d.ink, 0.9, false);
  if (alarm) pen.hair(cub(pt(c.x - 5, c.y - 4.6), pt(c.x - 2, c.y - 6.8), pt(c.x + 2, c.y - 6.8), pt(c.x + 5.2, c.y - 5.2), 8), 0.6, d.ink, 0.75);
}

/** The small round ear standing up off the crown; the far one a crescent behind it. */
function ear(d: Draw, far: boolean): void {
  const { pen } = d;
  const c = far ? pt(EAR.x + 3, EAR.y + 0.8) : EAR;
  const shape = ellipseAt(c.x, c.y, 5.8, 6.6, -0.3, 22);
  pen.fill(shape, far ? R.deep : R.fur, 1);
  if (far) return;
  pen.fill(ellipseAt(c.x + 0.9, c.y + 0.8, 4, 4.8, -0.3, 18), R.pink, 0.85);
  pen.clipped(shape, () => glaze(d.pen.ctx, c.x - 1.6, c.y + 1.8, 2.4, 2.4, 0, R.pinkDeep, 0.55));
  pen.stroke(closed(shape), 0.6, d.ink, 0.9, false);
}

type BodyPose = 'calm' | 'alarm';

function drawBody(d: Draw, pose: BodyPose): void {
  const { pen } = d;
  ear(d, true);
  ear(d, false);
  const shape = bodyShape();
  paintFur(d, PELT, {
    shape, n: 2300, len: 3, seed: 9401, tuft: 2, line: 1.15,
    dir: (p) => Math.PI - 0.05 + Math.max(-0.6, Math.min(0.8, p.y / 26)) + (p.x > 30 ? 0.12 : 0),
    wet: () => coatWash(d, shape),
  });
  // The haunch's soft shade on the flank in front of it; the line between the cream flank and the white belly.
  d.pen.clipped(shape, () => glaze(d.pen.ctx, -16, 6, 7, 12, 0.2, R.deep, 0.3));
  pen.hair(Array.from({ length: 24 }, (_, i) => pt(40 - i * 4, bellyLine(40 - i * 4) - 0.2)), 0.35, R.deep, 0.35);
  head(d, pose === 'alarm');
}

/** The neat snout, the pink nose, the shut mouth, the dark whisker marks and whiskers, the eye. */
function head(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const tip = artX(0);
  // The dark mark at the whiskers' roots, either side of the nose.
  glaze(ctx, tip - 6.4, -0.2, 3.4, 2.2, 0.2, R.tick, 0.65);
  const nose = ellipseAt(tip - 1.4, -0.6, 2, 1.8, 0.2, 18);
  pen.fill(nose, R.pink, 1);
  pen.clipped(nose, () => glaze(ctx, tip - 1, -1.4, 1.1, 0.7, 0, '#fbe0da', 0.8));
  pen.stroke(closed(nose), 0.45, d.ink, 0.85, false);
  // The mouth, shut: a short line back under the snout, the little white chin.
  pen.stroke(cub(pt(tip - 1.6, 1.3), pt(tip - 2.6, 2.2), pt(tip - 4.8, 2.8), pt(tip - 7.2, 2.6), 8), 0.55, d.ink, 0.85, false);
  // Whiskers, very long and fine.
  const rng = createRng(9421);
  for (let i = 0; i < 9; i++) {
    const root = pt(tip - 5.4 - rng() * 2.2, -1.4 + i * 0.4);
    const ang = -0.45 + i * 0.12 + (rng() - 0.5) * 0.08;
    const len = 15 + rng() * 8;
    const end = pt(root.x + Math.cos(ang) * len, root.y + Math.sin(ang) * len);
    pen.hair(cub(root, pt(root.x + len * 0.4, root.y + Math.sin(ang) * len * 0.25), pt(end.x - 2, end.y - 0.6), end, 8), 0.22, i % 3 === 0 ? R.pale : R.tick, 0.85);
    pen.dot(root.x, root.y, 0.3, R.tick, 0.8);
  }
  // The white spot over the eye, as on the game's kangaroo rat.
  glaze(ctx, EYE.x + 0.4, EYE.y - 8.4, 3, 1.7, -0.1, R.white, 0.95);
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
  ctx.fillRect(-40, from - 30, 80, to - from + 30);
  ctx.restore();
}

const LEG_PELT: Pelt = { base: R.fur, deep: R.deep, light: R.pale, hair: (_p, r) => (r < 0.3 ? R.back : r < 0.85 ? R.fur : R.warm) };

/** The hind foot's length, heel to the toes' roots, art units: half again a plain rat's. */
export const FOOT_LEN = 44;
/** The four long toes, far to near: their lengths and how far apart they sit across the foot. */
const HIND_TOES = [
  { len: 9, off: -3.4, ang: -0.42 },
  { len: 11.5, off: -1.2, ang: -0.14 },
  { len: 11, off: 1.1, ang: 0.12 },
  { len: 8.5, off: 3.2, ang: 0.38 },
] as const;
/** The foot's cream, lit and shaded. */
const FOOT_TOP = '#f7eedb';
const FOOT_CREAM = '#ecdcbc';
const FOOT_SHADE = '#c4ad86';
const FOOT_FUR = (_p: Pt, r: number): string => (r < 0.25 ? FOOT_SHADE : r < 0.7 ? FOOT_CREAM : FOOT_TOP);

/** One slim toe from `root` along `ang`, furred pale, outlined, a tiny dark claw hooked at its tip. */
function hindToe(d: Draw, root: Pt, len: number, ang: number, far: boolean): void {
  const { pen } = d;
  const [c, s] = [Math.cos(ang), Math.sin(ang)];
  // Along the toe by u, across it by v (+v is its underside).
  const at = (u: number, v: number): Pt => pt(root.x + c * u - s * v, root.y + s * u + c * v);
  const toe = smooth([at(-1, -1.7), at(len * 0.5, -1.3), at(len - 1, -1.05), at(len + 0.3, 0), at(len - 1, 1.15), at(len * 0.5, 1.35), at(-1, 1.7)], 2);
  pen.fill(toe, far ? FOOT_SHADE : FOOT_CREAM, 1);
  pen.clipped(toe, () => pen.fill(toe.map((q) => pt(q.x - s * 0.9, q.y + c * 0.9)), FOOT_SHADE, far ? 0.4 : 0.6));
  pen.stroke(closed(toe), 0.45, d.ink, 0.9, false);
  // A knuckle crease, and the tiny claw hooked down off the tip.
  pen.hair([at(len * 0.55, -1.2), at(len * 0.52, 1.2)], 0.28, FOOT_SHADE, 0.9);
  const claw = smooth([at(len - 0.6, -0.75), at(len + 1.6, -0.35), at(len + 2.9, 0.9), at(len + 1.4, 0.5), at(len - 0.4, 0.75)], 1);
  pen.fill(claw, '#2a1d12', 1);
  pen.hair([at(len + 0.2, -0.45), at(len + 1.7, -0.15)], 0.22, R.pale, 0.7);
}

/** Corner-cutting smoothing of a closed outline. */
function smooth(pts: readonly Pt[], passes: number): Pt[] {
  let out = [...pts];
  for (let k = 0; k < passes; k++) {
    out = out.flatMap((p, i) => {
      const q = out[(i + 1) % out.length]!;
      return [pt(0.75 * p.x + 0.25 * q.x, 0.75 * p.y + 0.25 * q.y), pt(0.25 * p.x + 0.75 * q.x, 0.25 * p.y + 0.75 * q.y)];
    });
  }
  return out;
}

const FOOT_PELT: Pelt = { base: FOOT_CREAM, deep: FOOT_SHADE, light: FOOT_TOP, hair: FOOT_FUR };

/**
 * The HUGE hind foot, drawn from the heel along +x turned by `dir`: a long
 * furred foot, pale cream with a soft shadow under it, the dark sole along
 * its underside, four distinct slim toes with tiny claws.
 */
function hindFoot(d: Draw, heel: Pt, dir: number, shadow: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  ctx.save();
  ctx.translate(heel.x, heel.y);
  ctx.rotate(dir);
  const L = FOOT_LEN;
  if (shadow) {
    glaze(ctx, L * 0.5, 7, L * 0.66, 3, 0, '#1c140c', 0.5);
    glaze(ctx, L * 0.5, 6.4, L * 0.5, 1.8, 0, '#1c140c', 0.35);
  }
  // The toes, far ones first, rooted under the foot's front.
  HIND_TOES.forEach((t, i) => hindToe(d, pt(L - 3, 1 + t.off), t.len, t.ang, i < 2));
  // The long dark sole along the underside, heel to toes.
  const sole = ribbon([pt(-3, 3.2), pt(L * 0.35, 4.6), pt(L - 1, 3.8)], (u) => 2.4 - 0.6 * u).shape;
  pen.fill(sole, R.deep, 1);
  pen.stroke(closed(sole), 0.4, d.ink, 0.8, false);
  // The foot: a rounded heel, a long furred instep, the ball where the toes spread.
  const foot = smooth([
    pt(-5.4, 0.6), pt(-4.6, -4.4), pt(-0.5, -6.2), pt(7, -5.6), pt(20, -3.8), pt(L - 7, -2.8), pt(L - 1, -3), pt(L + 1.6, 0.6),
    pt(L - 0.6, 3.4), pt(L - 8, 3.8), pt(24, 4.1), pt(8, 4.4), pt(-1.5, 4.3), pt(-4.6, 3),
  ], 3);
  paintFur(d, FOOT_PELT, {
    shape: foot, n: 340, len: 2, seed: 9446, tuft: 1.6, line: 0.8, dir: () => 0.05,
    wet: () => {
      const g = ctx.createLinearGradient(0, -5, 0, 4.5);
      g.addColorStop(0, FOOT_TOP);
      g.addColorStop(0.5, FOOT_CREAM);
      g.addColorStop(1, FOOT_SHADE);
      ctx.fillStyle = g;
      ctx.fillRect(-8, -7, L + 12, 14);
      glaze(ctx, -1.5, -1.6, 4.6, 3, 0, R.fur, 0.7);
    },
  });
  // The ankle crease and the ball of the foot.
  pen.hair(cub(pt(2.5, -4.6), pt(3.2, -2.4), pt(3, 0), pt(2, 2), 6), 0.35, R.footDeep, 0.8);
  pen.hair(cub(pt(L - 6.5, -2), pt(L - 5.6, -0.6), pt(L - 5.6, 1.2), pt(L - 6.4, 3), 6), 0.35, R.footDeep, 0.7);
  ctx.restore();
}

/** The forepaw from the shoulder: a short furred arm and a tiny pale hand, held tucked up under the chin. */
function drawFore(d: Draw): void {
  paintFur(d, LEG_PELT, { shape: ribbon(cub(pt(0, -4), pt(0.6, 1), pt(1, 4), pt(1.6, 7), 10), (u) => 4.6 - 2.2 * u).shape, n: 60, len: 1.2, seed: 9431, tuft: 0.6, line: 0.7, dir: () => Math.PI / 2 + 0.25 });
  const hand = ellipseAt(2.4, 7.8, 1.5, 1.1, 0.3, 14);
  d.pen.fill(hand, R.foot, 1);
  d.pen.stroke(closed(hand), 0.4, d.ink, 0.85, false);
  for (const o of [-0.5, 0, 0.5]) d.pen.hair([pt(3.2, 7.6 + o), pt(4.6, 7.9 + o * 1.4)], 0.35, R.pinkDeep, 0.9);
  fadeRoot(d.pen.ctx, -4, 2);
}

/** Where the heel sits on the hind leg sprite (art units from the hip, hanging plumb). */
export const HEEL = pt(-17, 22);

/**
 * The haunch, in the leg's frame (sitting, the leg turns 0.12 from the body):
 * the big thigh muscle that drives the jump, a rounded bulge over the hip
 * with the white hip stripe across it, lit on top, shaded underneath.
 */
const HAUNCH = { c: pt(-2, -9), rx: 16, ry: 14, tilt: -0.35 } as const;
/** The body's hip stripe, as the leg's frame sees it. */
const LEG_STRIPE = { a: pt(5.9, 9.3), b: pt(-21.4, -14.7), half: 2.6 } as const;

function haunch(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const { c, rx, ry, tilt } = HAUNCH;
  const s = ellipseAt(c.x, c.y, rx, ry, tilt, 44);
  const stripe = ribbon([LEG_STRIPE.a, pt((LEG_STRIPE.a.x + LEG_STRIPE.b.x) / 2 - 1, (LEG_STRIPE.a.y + LEG_STRIPE.b.y) / 2 + 1), LEG_STRIPE.b], (u) => 2 * LEG_STRIPE.half * (1 - 0.35 * u)).shape;
  const onStripe = (p: Pt): boolean => {
    const { a, b, half } = LEG_STRIPE;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - (a.x + dx * u), p.y - (a.y + dy * u)) < half * (1 - 0.35 * u);
  };
  const color = (p: Pt, r: number): string => {
    if (onStripe(p)) return r < 0.75 ? R.white : R.pale;
    if (p.y < c.y - ry * 0.45) return r < 0.3 ? R.tick : r < 0.72 ? R.back : R.fur;
    return r < 0.1 ? R.tick : r < 0.3 ? R.back : r < 0.75 ? R.fur : R.warm;
  };
  // Painted without an outline, so its top and back melt into the back's fur.
  pen.clipped(s, () => {
    const g = ctx.createRadialGradient(c.x + 4, c.y - 6, 1, c.x - 1, c.y, rx * 1.15);
    g.addColorStop(0, '#dcb47e');
    g.addColorStop(0.55, R.fur);
    g.addColorStop(1, '#a98257');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - rx - 2, c.y - ry - 2, 2 * rx + 4, 2 * ry + 4);
    pen.fill(stripe, R.white, 0.95);
  });
  hairs(d, s, { dir: (p) => Math.PI + 1.1 * ((p.y - c.y) / ry) - 0.5 * ((p.x - c.x) / rx), color }, 620, 9404, 2.4, 0.42, 0.8);
  pen.clipped(s, () => {
    glaze(ctx, c.x + 3, c.y - 7, rx * 0.5, ry * 0.3, tilt, R.pale, 0.4);
    pen.crescent(s, pt(-2.5, -3.5), () => pen.fill(s, R.deep, 0.42));
  });
  // The muscle's contour in ink round its front and underside, melting into the back's fur behind.
  const rim = (from: number, to: number, n: number): Pt[] => Array.from({ length: n }, (_, i) => {
    const th = from + ((to - from) * i) / (n - 1);
    const [x, y] = [Math.cos(th) * rx, Math.sin(th) * ry];
    return pt(c.x + x * Math.cos(tilt) - y * Math.sin(tilt), c.y + x * Math.sin(tilt) + y * Math.cos(tilt));
  });
  pen.hair(rim(-1.5, 2.3, 30), 0.85, d.ink, 0.85);
  pen.hair(rim(-1.9, -1.5, 5), 0.5, d.ink, 0.4);
  pen.hair(rim(2.3, 2.8, 5), 0.5, d.ink, 0.4);
}

/** The hind leg from the hip: the powerful haunch, the furred shank down to the heel, then the HUGE foot along the ground. */
function drawHind(d: Draw): void {
  hindFoot(d, HEEL, -0.02, true);
  paintFur(d, LEG_PELT, { shape: ribbon(cub(pt(1, -4), pt(5, 7), pt(-7, 17), HEEL, 14), (u) => 15 - 8 * u).shape, n: 300, len: 2, seed: 9441, tuft: 1.1, line: 0.85, dir: () => Math.PI / 2 + 0.5 });
  haunch(d);
}

/** The hind leg stretched out straight from the hip (along +y), ankle extended, the big foot in line with the shank, toes last: as it trails into the snake's mouth. */
function drawHindTrail(d: Draw): void {
  const heel = pt(0.6, 18);
  hindFoot(d, heel, Math.PI / 2, false);
  paintFur(d, LEG_PELT, { shape: ribbon(cub(pt(0, -9), pt(2.4, 0), pt(1.6, 10), heel, 14), (u) => 16 - 10 * u).shape, n: 300, len: 2, seed: 9447, tuft: 1.1, line: 0.85, dir: () => Math.PI / 2 });
  fadeRoot(d.pen.ctx, -10, -1);
}

type LegPose = 'fore' | 'hind' | 'trail';
const drawLeg = (d: Draw, pose: LegPose): void => (pose === 'fore' ? drawFore(d) : pose === 'hind' ? drawHind(d) : drawHindTrail(d));
export const RAT_LEG: SpriteArt<LegPose> = { frame: 136, res: 7, poses: ['fore', 'hind', 'trail'], draw: drawLeg };

/** A burst of sand: grains and a soft dusty puff, along +x. */
function drawSand(d: Draw): void {
  const { pen } = d;
  const rng = createRng(9451);
  glaze(pen.ctx, 4, 0, 14, 9, 0, R.sand, 0.95);
  glaze(pen.ctx, 8, -1, 9, 6, 0, '#fff6e2', 0.8);
  for (let i = 0; i < 70; i++) {
    const a = (rng() - 0.5) * 1.3;
    const q = rng() ** 0.6 * 15;
    const p = pt(Math.cos(a) * q - 2, Math.sin(a) * q);
    const g = 0.22 + rng() * 0.4;
    pen.dot(p.x + 0.2, p.y + 0.3, g, R.sandDeep, 0.7);
    pen.dot(p.x, p.y, g, i % 3 === 0 ? '#fffaf0' : R.pale, 1);
  }
}

export const SAND_PUFF: SpriteArt<'puff'> = { frame: 40, res: 8, poses: ['puff'], draw: drawSand };
