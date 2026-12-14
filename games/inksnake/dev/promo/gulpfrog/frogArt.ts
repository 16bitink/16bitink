import { createRng } from '../../../src/logic/rng';
import { blob } from '../../../src/art/groundKit';
import { bezier, closed, cub, type Draw, oval, pt, TAU } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { ellipseAt, glaze, skinWash } from '../../../src/art/critters/preyKit';
import type { SpriteArt } from '../../../src/art/types';
import { mix } from '../../../src/art/wash';
import { BALL_RX, BALL_RY } from './story';

/**
 * The Indian bullfrog from the side, facing +x: the game's painted top-down
 * bullfrog (chapters/jungleCrittersFrog.ts) walked round to the camera as a
 * breeding male: slick, wet yellow-green skin, greener on the snout, dark
 * olive mottles on the back and flanks, broken glandular ridges, the pale
 * stripe down the middle of the back, a long pointed snout, gold eyes with a
 * level black pupil, a big brown eardrum, a cream throat and belly, and the
 * two BLUE vocal sacs that balloon out of the corners of its shut mouth when
 * it calls: thin stretched skin, not balls. Painted as the game's critters:
 * washes, soft glazes, a little hatching in the shade, thin ink.
 * Here the body, the head and a sac; frogLimbs.ts has the long legs.
 *
 * Art units; PER_ART world units to one.
 */
export const PER_ART = 6.6;

export const FROG_YELLOW = {
  back: '#cfc23a', backLit: '#ece27e', head: '#b9c443', lime: '#a3bd3c', deep: '#433f12', shade: '#8a8424',
  blotch: '#4f4c1d', blotchLit: '#7c7633', ridge: '#e6dc8c', stripe: '#f2e79a',
  belly: '#f5efcf', bellyCool: '#dcd2a2', bellyDeep: '#9f9558', gold: '#e9b23c', goldDeep: '#865614', pupil: '#121014',
  tymp: '#8c6a2e', web: '#9a9440',
} as const;
const F = FROG_YELLOW;

/** Ink widths: thin, as a painter's line, not a cartoon's. */
const OUTLINE = 0.62;
const INNER = 0.26;

const RX = BALL_RX / PER_ART;
const RY = BALL_RY / PER_ART;

/** The body's outline about its middle: a long oval, its back a little flatter with the hump over the hips, its belly round. */
function bodyShape(): Pt[] {
  const n = 96;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    // The sacral hump over the hips (x < 0 is the rump).
    const hump = s < 0 ? 1 + 0.08 * Math.exp(-(((c + 0.45) / 0.3) ** 2)) : 1;
    return pt(c * RX, s * RY * hump);
  });
}

/** Where the yellow-green back meets the cream belly along the flank, y at x. */
const flankLine = (x: number): number => RY * (0.3 + 0.08 * Math.sin(x * 0.09 + 0.4));

/** The dark olive mottles on the back and flanks (x, y, size): bigger and longer over the hips. */
const MOTTLES: readonly (readonly [number, number, number])[] = [
  [-24, -9, 2.8], [-14, -2, 2.4], [-29, 0, 2], [-5, -8, 2], [4, -1, 1.8], [-19, -14, 1.9], [12, -7, 1.6], [-32, -10, 1.6],
  [21, -2, 1.3], [-9, 3, 1.5], [9, -13, 1.4], [-26, 5, 1.4], [26, -9, 1.1], [0, 4, 1.2],
];

/** Broken glandular ridges along the upper flank (from, to). */
const RIDGES: readonly (readonly [Pt, Pt])[] = [
  [pt(25, -12.5), pt(15, -14.6)], [pt(12, -15), pt(1, -16)], [pt(-2, -16), pt(-13, -15.4)], [pt(-16, -15), pt(-27, -12.6)],
  [pt(18, -7.5), pt(8, -9)], [pt(4, -9.4), pt(-8, -9.8)], [pt(-11, -9.4), pt(-22, -7.6)],
];

function backWash(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  // The cream belly first, cooler where it turns under.
  const g = ctx.createLinearGradient(0, RY * 0.2, 0, RY);
  g.addColorStop(0, F.belly);
  g.addColorStop(1, F.bellyCool);
  ctx.fillStyle = g;
  ctx.fillRect(-RX - 2, -RY - 2, 2 * RX + 4, 2 * RY + 4);
  // The yellow-green back down to the flank line, a wash with a soft wet edge into the cream.
  const back = [...Array.from({ length: 41 }, (_, i) => { const x = -RX - 2 + (i / 40) * (2 * RX + 4); return pt(x, flankLine(x)); }), pt(RX + 3, -RY - 6), pt(-RX - 3, -RY - 6)];
  pen.fill(back, F.back, 0.94);
  const rng = createRng(18101);
  for (let i = 0; i < 46; i++) {
    const x = -RX + rng() * 2 * RX;
    pen.fill(blob(pt(x, flankLine(x) + (rng() - 0.4) * 2.6), 1.2 + rng() * 1.8, 0.8 + rng() * 1, rng, 0.35, 10, rng() * TAU), mix(F.back, F.belly, 0.45), 0.45);
  }
  // Wet-in-wet: greener towards the head, warmer over the hips, the light pooling high on the back.
  glaze(d, RX * 0.6, -RY * 0.35, 12, 8, 0, F.lime, 0.5);
  glaze(d, -RX * 0.55, -RY * 0.2, 13, 9, 0, '#d6b23a', 0.35);
  glaze(d, RX * 0.05, -RY * 0.62, 20, 6, -0.05, F.backLit, 0.6);
  glaze(d, -RX * 0.1, flankLine(0) - 1.5, RX * 0.9, 2.2, 0, F.shade, 0.32);
}

function mottles(d: Draw): void {
  const { pen } = d;
  const rng = createRng(18121);
  for (const [x, y, r] of MOTTLES) {
    const c = pt(x, y);
    const b = blob(c, r * 1.5, r * 0.95, rng, 0.42, 14, (rng() - 0.5) * 0.5);
    pen.fill(b, F.blotch, 0.55);
    pen.fill(b.map((p) => pt(c.x + (p.x - c.x) * 0.55 - 0.3, c.y + (p.y - c.y) * 0.55 - 0.3)), F.blotchLit, 0.3);
    pen.hair(closed(b).slice(5, 12), INNER * 0.8, d.ink, 0.35);
  }
}

function ridges(d: Draw): void {
  const { pen } = d;
  for (const [a, b] of RIDGES) {
    const line = bezier(a, pt((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.3), b, 6);
    pen.hair(line, 0.7, F.ridge, 0.6);
    pen.hair(line.map((p) => pt(p.x + 0.1, p.y + 0.45)), INNER * 0.8, d.ink, 0.35);
  }
}

function paintBody(d: Draw, shape: readonly Pt[]): void {
  const { pen } = d;
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    backWash(d);
    mottles(d);
    ridges(d);
    // The pale stripe down the middle of the back, along its top edge.
    pen.hair(shape.slice(53, 92).map((p) => pt(p.x, p.y + 1.1)), 1, F.stripe, 0.55);
    // Round: the core shade along the belly's turn and the rump, a little hatching in it, light bounced up under the belly.
    pen.crescent(shape, pt(-RX * 0.06, -RY * 0.16), () => pen.fill(shape, F.deep, 0.26));
    pen.crescent(shape, pt(-RX * 0.04, -RY * 0.1), () => pen.hatch(shape, 1.6, 0.9, 0.22, { color: d.ink, alpha: 0.14 }));
    glaze(d, RX * 0.05, RY * 0.9, RX * 0.65, 2.4, 0, '#efe3ad', 0.45);
    // Wet skin: soft windows of light and a few beads.
    glaze(d, RX * 0.12, -RY * 0.66, 9, 1.6, -0.06, PAPER_FILL, 0.5);
    glaze(d, -RX * 0.42, -RY * 0.52, 4, 1, 0.2, PAPER_FILL, 0.42);
    const rng = createRng(18131);
    for (let i = 0; i < 26; i++) pen.dot(-RX * 0.8 + rng() * RX * 1.6, -RY * 0.8 + rng() * RY * 0.75, 0.22 + rng() * 0.25, PAPER_FILL, 0.5);
    // Fine grain.
    for (let i = 0; i < 90; i++) pen.dot(-RX + rng() * 2 * RX, -RY + rng() * 2 * RY, 0.24, rng() < 0.55 ? F.deep : F.ridge, 0.22);
  });
}

function drawBody(d: Draw): void {
  const shape = bodyShape();
  paintBody(d, shape);
  d.pen.stroke(closed(shape), OUTLINE, d.ink, 0.95);
}

/** Its body, the origin its middle, along +x. */
export const FROG_BODY: SpriteArt<'body'> = { frame: 2 * RX + 12, res: 8, poses: ['body'], draw: drawBody };

export type HeadPose = 'calm' | 'alarm';
/** The head's root (its origin) along the axis from the nose, world units. */
export const HEAD_ROOT = 204;
/** The nose's art x. */
const NOSE = HEAD_ROOT / PER_ART;
/** The corner of the mouth, under the eardrum, where the vocal sacs swell out (art units from the head's root, +y down). */
const MOUTH_CORNER: Pt = pt(3.6, 4.6);
/** The eye's middle (art units from the head's root): set well back, so the jaws can close over the snout in front of it. */
export const EYE_AT: Pt = pt(10, -11.6);
const EYE = EYE_AT;
/** The front of the eye's lid along the axis from the nose, world units: lips short of it leave the eye outside. */
export const EYE_FRONT = HEAD_ROOT - (EYE_AT.x + 6.4) * PER_ART;

/** The head's outline: from the nape over the eye's bump, down the long pointed snout, back along the chin and the throat. */
const HEAD: readonly Pt[] = [
  ...cub(pt(-7, -14.6), pt(-2, -15.2), pt(1.4, -15.4), pt(4, -15.6), 8),
  ...cub(pt(4, -15.6), pt(6, -19.4), pt(14, -19.6), pt(16, -15.4), 12).slice(1),
  ...cub(pt(16, -15.4), pt(22.6, -13.4), pt(NOSE - 2.4, -8.6), pt(NOSE, -3.2), 10).slice(1),
  ...cub(pt(NOSE, -3.2), pt(NOSE + 0.6, -1.4), pt(NOSE + 0.2, 0.4), pt(NOSE - 1, 1.2), 5).slice(1),
  ...cub(pt(NOSE - 1, 1.2), pt(24, 7), pt(14, 12.4), pt(4, 12.8), 12).slice(1),
  ...cub(pt(4, 12.8), pt(0, 13), pt(-4, 13), pt(-7, 13), 6).slice(1),
];
/** The long shut mouth: from under the snout's point, back level, curving down to its corner under the eardrum. */
const MOUTH: readonly Pt[] = [...cub(pt(NOSE - 0.6, 0.2), pt(22, 0.6), pt(14, 1.2), pt(8.4, 2.6), 14), ...cub(pt(8.4, 2.6), pt(6.4, 3.2), pt(4.8, 4), MOUTH_CORNER, 6).slice(1)];

/** The bulging gold eye under a green lid: a level black pupil, fine grain, the lid's shadow, a wet glint; stretched open in alarm. */
function drawEye(d: Draw, alarm: boolean): void {
  const { pen } = d;
  const r = alarm ? 5.2 : 4.8;
  const c = EYE;
  const lid = oval(c.x, c.y, r * 1.22, r * 1.14, 28);
  pen.fill(lid.map((p) => pt(p.x + 0.4, p.y + 0.9)), F.deep, 0.3);
  skinWash(d, lid, F.head, F.deep, { at: pt(c.x - r * 0.4, c.y - r * 0.6), r: r * 0.9 }, 0.36);
  pen.stroke(closed(lid), INNER * 1.6, d.ink, 0.85, false);
  const ry = alarm ? r * 0.95 : r * 0.82;
  const ball = oval(c.x + 0.3, c.y + 0.2, r, ry, 28);
  pen.fill(ball, PAPER_FILL, 1);
  pen.fill(ball, F.gold, 0.95);
  pen.clipped(ball, () => {
    glaze(d, c.x - 0.6, c.y + 1.4, r * 0.7, r * 0.5, 0, '#f6d27a', 0.7);
    pen.crescent(ball, pt(-r * 0.18, -r * 0.3), () => pen.fill(ball, F.goldDeep, 0.55));
    const rng = createRng(18141);
    for (let i = 0; i < 34; i++) {
      const a = rng() * TAU;
      pen.hair([pt(c.x + Math.cos(a) * r * 0.5, c.y + Math.sin(a) * r * 0.45), pt(c.x + Math.cos(a) * r * 0.92, c.y + Math.sin(a) * r * 0.88)], 0.16, rng() < 0.5 ? F.goldDeep : '#5a360c', 0.45);
    }
    pen.fill(ellipseAt(c.x + 0.5, c.y + 0.3, r * 0.64, r * (alarm ? 0.27 : 0.31), 0, 22), F.pupil, 1);
    pen.fill(ball.map((p) => pt(p.x, p.y - ry * 1.6)), '#3a2208', alarm ? 0.3 : 0.5);
  });
  pen.stroke(closed(ball), INNER * 2, d.ink, 0.95, false);
  pen.dot(c.x - 1.6, c.y - 1.7, 0.95, PAPER_FILL, 0.95);
  pen.dot(c.x + 2, c.y + 1.8, 0.4, PAPER_FILL, 0.6);
}

/** The big brown eardrum behind the eye, the fold curving over it down to the mouth's corner. */
function eardrum(d: Draw): void {
  const { pen } = d;
  const c = pt(3.4, -5.8);
  const ear = oval(c.x, c.y, 3, 3.1, 22);
  pen.fill(ear, F.tymp, 0.9);
  pen.clipped(ear, () => {
    pen.crescent(ear, pt(0.8, 1), () => pen.fill(ear, F.deep, 0.45));
    glaze(d, c.x - 0.9, c.y - 1.2, 1.5, 0.8, -0.4, PAPER_FILL, 0.4);
  });
  pen.hair(closed(ear), INNER * 1.4, d.ink, 0.75);
  // The supratympanic fold.
  const fold = cub(pt(c.x + 4.6, c.y - 4.4), pt(c.x + 1, c.y - 5.4), pt(c.x - 4, c.y - 3), pt(c.x - 3, c.y + 4.2), 12);
  pen.hair(fold, 0.9, F.ridge, 0.6);
  pen.hair(fold.map((p) => pt(p.x + 0.3, p.y + 0.6)), INNER, d.ink, 0.4);
}

function paintHead(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const g = ctx.createLinearGradient(0, -20, 0, 13);
  g.addColorStop(0, F.backLit);
  g.addColorStop(0.24, F.back);
  g.addColorStop(0.6, mix(F.back, F.shade, 0.25));
  g.addColorStop(0.64, F.belly);
  g.addColorStop(1, F.bellyCool);
  ctx.fillStyle = g;
  ctx.fillRect(-12, -24, 50, 40);
  // Under the mouth's line everything is throat: cream, cool in its shade.
  pen.fill([...MOUTH, pt(-9, 6), pt(-9, 16), pt(36, 16), pt(36, 0.4)], F.belly, 0.95);
  glaze(d, 18, 7, 12, 4, -0.3, F.bellyCool, 0.55);
  glaze(d, 4, 10, 10, 4, 0, F.bellyDeep, 0.3);
  // The snout greener, light along its ridge, a little shade under the eye.
  glaze(d, 24, -6, 8, 4.5, 0.5, F.lime, 0.6);
  glaze(d, 12, -8, 9, 5, 0, F.head, 0.5);
  glaze(d, 21, -11.4, 6, 1.2, 0.45, PAPER_FILL, 0.4);
  glaze(d, 6, -2, 9, 4, 0, F.shade, 0.28);
  const rng = createRng(18161);
  for (const [x, y, r] of [[18, -6, 1.2], [23, -4, 0.9], [-2, -11, 1.4], [6, -1.6, 1]] as const) {
    const b = blob(pt(x, y), r * 1.4, r, rng, 0.4, 12, rng());
    pen.fill(b, F.blotch, 0.45);
  }
  // The pale stripe along the top of the head to the snout.
  pen.hair(HEAD.slice(0, 26).map((p) => pt(p.x, p.y + 1)), 0.8, F.stripe, 0.55);
  for (let i = 0; i < 18; i++) pen.dot(-4 + rng() * 30, -14 + rng() * 12, 0.24, PAPER_FILL, 0.45);
  pen.crescent(HEAD, pt(-1, -2.4), () => pen.fill(HEAD, F.deep, 0.18));
}

function drawHead(d: Draw, pose: HeadPose): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(HEAD, PAPER_FILL, 1);
  pen.clipped(HEAD, () => paintHead(d));
  pen.fill(ellipseAt(NOSE - 3.4, -5.6, 0.7, 0.5, 0.5, 12), F.deep, 0.9);
  // The mouth: shut, a firm thin line with a lit lip under it.
  pen.hair(MOUTH.map((p) => pt(p.x - 0.1, p.y + 0.7)), 0.7, PAPER_FILL, 0.55);
  pen.stroke(MOUTH, INNER * 2.4, d.ink, 0.9, false);
  eardrum(d);
  drawEye(d, pose === 'alarm');
  pen.stroke(HEAD.slice(5), OUTLINE, d.ink, 0.95);
  // Its back melts into the body behind.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const fade = ctx.createLinearGradient(-8, 0, 1.5, 0);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(-14, -30, 15.5, 60);
  ctx.restore();
}

/** Its head, the origin at its root, along +x; the mouth always shut. */
export const FROG_HEAD: SpriteArt<HeadPose> = { frame: 72, res: 9, poses: ['calm', 'alarm'], draw: drawHead };

/** How far a swelling sac's middle moves from the mouth's corner, in shares of its radius: back, and down. */
const SAC_SHIFT = pt(-0.18, 0.2);
/** A sac's middle in the head's frame (world units, +x forward from the head's root, +y down), at radius `r`. */
export const sacOffset = (r: number): Pt => pt(MOUTH_CORNER.x * PER_ART + SAC_SHIFT.x * r, MOUTH_CORNER.y * PER_ART + SAC_SHIFT.y * r);

/** A sac's radius in art units at full stretch; drawn scaled to its fullness. */
export const SAC_ART = 10;
/** Where the sac grows from (the mouth's corner), from its middle in its own frame: up and forward. */
const SAC_ROOT = pt(-SAC_SHIFT.x * SAC_ART, -SAC_SHIFT.y * SAC_ART);

/** The way from the sac's middle to its root. */
const TOWARD = Math.atan2(SAC_ROOT.y, SAC_ROOT.x);

/** The sac's edge at angle `a` about its middle: a balloon of skin, longer than deep, drawn in where it leaves the mouth's corner. */
function sacEdge(a: number): Pt {
  const r = SAC_ART;
  const pinch = 1 - 0.2 * Math.max(0, Math.cos(a - TOWARD)) ** 2;
  return pt(Math.cos(a) * r * 1.1 * pinch, Math.sin(a) * r * 0.92 * pinch);
}
const sacShape = (): Pt[] => Array.from({ length: 48 }, (_, i) => sacEdge((i / 48) * TAU));

/**
 * A vocal sac blown up: thin blue skin stretched tight, a light sky blue in the middle where the light passes
 * through it, deepening to a darker blue rim where it turns away, the frog's own skin where it grows out of the
 * mouth's corner, faint stretch lines, a soft sheen. Inked faintly only round its far side, so nothing hard
 * divides it from the skin it grows out of. Drawn a little translucent (frogDraw.ts).
 */
function drawSac(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = SAC_ART;
  const shape = sacShape();
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    const g = ctx.createRadialGradient(-r * 0.15, -r * 0.12, r * 0.05, 0, 0, r * 1.12);
    g.addColorStop(0, '#d6ecff');
    g.addColorStop(0.42, '#9fcaf4');
    g.addColorStop(0.78, '#5f97dc');
    g.addColorStop(1, '#2f5aa8');
    ctx.fillStyle = g;
    ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
    // Where it grows out of the corner it is still the frog's cream-and-yellow skin.
    glaze(d, SAC_ROOT.x, SAC_ROOT.y, r * 0.62, r * 0.4, TOWARD + Math.PI / 2, F.belly, 0.75);
    glaze(d, SAC_ROOT.x + 0.4, SAC_ROOT.y - 0.8, r * 0.4, r * 0.26, 0, F.back, 0.4);
    // The underside deeper, where it turns away from the light.
    glaze(d, -r * 0.05, r * 0.8, r * 0.9, r * 0.28, 0, '#2a4f9a', 0.35);
    // Faint stretch lines curving round it from the corner.
    for (let i = 0; i < 6; i++) {
      const end = sacEdge(TOWARD + Math.PI * (0.55 + (i / 5) * 0.9));
      const mid = pt((SAC_ROOT.x + end.x) / 2, (SAC_ROOT.y + end.y) / 2);
      const bow = pt(mid.x * 1.25 - SAC_ROOT.x * 0.1, mid.y * 1.25 - SAC_ROOT.y * 0.1);
      pen.hair(bezier(SAC_ROOT, bow, end, 10).slice(3), 0.14, '#2a4f9a', 0.13);
    }
    // The sheen: a soft window of light and a small glint, wet but not glassy.
    glaze(d, -r * 0.4, -r * 0.3, r * 0.42, r * 0.2, -0.5, PAPER_FILL, 0.5);
    pen.dot(-r * 0.5, -r * 0.36, r * 0.05, PAPER_FILL, 0.6);
  });
  // A faint line only round its far side: towards the corner it melts into the skin.
  const rim = Array.from({ length: 31 }, (_, i) => sacEdge(TOWARD + Math.PI * (0.45 + (i / 30) * 1.1)));
  pen.stroke(rim, INNER * 1.2, mix(d.ink, '#2a4f9a', 0.5), 0.55, false);
}

export const FROG_SAC: SpriteArt<'sac'> = { frame: 2 * SAC_ART + 6, res: 12, poses: ['sac'], draw: drawSac };
