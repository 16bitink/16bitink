import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { BURM } from './rockArt';

/**
 * The African rock python's head (deer/burmeseHead.ts re-coloured: the same
 * python build, an olive-tan ground, the dark spearhead on the crown edged
 * pale, the dark stripe through the eye and the dark wedge under it) from the side, facing +x, for a neck 24 units
 * deep (it meets the strip at x = 0), seen a little from above so the crown
 * shows: the dark brown arrowhead over the top, its point running forward
 * to the snout; a pale buff stripe under it; the dark stripe from the
 * nostril through the eye back to the corner of the mouth; the dark wedge
 * under the eye; cream lips with the heat pits notched into them; an amber
 * eye with an upright pupil and a catchlight. Poses: 'shut', and 'gape'
 * (the jaws thrown wide, the pink mouth showing).
 */
export type RockPose = 'shut' | 'gape';

const P = {
  top: '#c2ad7a', cheek: '#ab9562', low: '#82704a', lip: '#e8dfbf', lipDeep: '#b0a576', pit: '#33261a',
  iris: '#5a3c1e', irisLit: '#8a6232', irisDeep: '#24160a', pupil: '#050302', brow: '#d9c793', mouth: '#c47d78', throat: '#5a2a2a', tooth: '#f6f0e0',
} as const;

/** The snout tip, art units. */
export const ROCK_SNOUT: Pt = pt(50, 0);
const RICTUS: Pt = pt(13, 4.6);
const HINGE: Pt = pt(4, 4);

/**
 * A python's head, not a tube: 24 deep where the neck meets it (x = -10 .. 0),
 * swelling to about 40 at the jaw angles (x ≈ 4 .. 10), a rounded triangle
 * tapering to a blunt, rounded snout about 14 deep; the neck pinches in
 * behind the jaw angles.
 */
const TOP: readonly Pt[] = [
  ...cub(pt(-10, -12), pt(-3.6, -12.2), pt(-1.6, -19.2), pt(8, -20), 10),
  ...cub(pt(8, -20), pt(20, -19.4), pt(32, -13.8), pt(42, -9), 12).slice(1),
  ...cub(pt(42, -9), pt(48, -6.8), pt(50.8, -3.8), pt(50, 0), 8).slice(1),
];
const LIP: readonly Pt[] = cub(ROCK_SNOUT, pt(42, 2), pt(26, 3.6), RICTUS, 14);
/** The mouth line past its corner, curving down to the jaw angle. */
const MOUTH_BACK: readonly Pt[] = cub(RICTUS, pt(8, 5.4), pt(4, 7.6), pt(1, 11), 6);
const CHIN: readonly Pt[] = [
  ...cub(pt(50, 0), pt(50.3, 3.2), pt(47.2, 5.8), pt(39, 7.8), 8),
  ...cub(pt(39, 7.8), pt(28, 10.6), pt(15, 17.6), pt(5, 20), 12).slice(1),
  ...cub(pt(5, 20), pt(-1.6, 20.6), pt(-4.4, 12.8), pt(-10, 12), 8).slice(1),
];
const HEAD: readonly Pt[] = [...TOP, ...CHIN.slice(1)];
const SKULL: readonly Pt[] = [...TOP, ...LIP.slice(1), ...cub(RICTUS, pt(8, 5), pt(0, 5.6), pt(-10, 5.6), 6).slice(1)];
const JAW: readonly Pt[] = [...LIP, ...cub(RICTUS, pt(8, 5), pt(0, 5.6), pt(-10, 5.6), 6).slice(1), ...[...CHIN].reverse()];
/** The lower jaw's lip and chin, from the snout back to the jaw angle. */
const LOWER: readonly Pt[] = [...LIP, ...MOUTH_BACK.slice(1), ...[...CHIN].reverse().filter((p) => p.x >= 1.5)];

/** The upper lip's y at x (on LIP). */
function lipY(x: number): number {
  for (let i = 1; i < LIP.length; i++) {
    const a = LIP[i - 1]!;
    const b = LIP[i]!;
    if ((a.x - x) * (b.x - x) <= 0) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
  }
  return LIP[LIP.length - 1]!.y;
}

const shift = (pts: readonly Pt[], dy: number): Pt[] => pts.map((p) => pt(p.x, p.y + dy));
const turn = (pts: readonly Pt[], a: number): Pt[] =>
  pts.map((p) => pt(HINGE.x + (p.x - HINGE.x) * Math.cos(a) - (p.y - HINGE.y) * Math.sin(a), HINGE.y + (p.x - HINGE.x) * Math.sin(a) + (p.y - HINGE.y) * Math.cos(a)));

/** The arrowhead over the crown: from a point near the snout, widening back over the head. */
function arrowhead(): Pt[] {
  const top = TOP.filter((p) => p.x <= 46);
  const depth = (x: number): number => 0.8 + 10.4 * Math.max(0, Math.min(1, (46 - x) / 50)) ** 0.75;
  return [...top, ...[...top].reverse().map((p) => pt(p.x, p.y + depth(p.x)))];
}

function eye(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = pt(35.4, -5.2);
  const r = 3.4;
  const ball = oval(c.x, c.y, r, r * 0.92, 24);
  pen.fill(oval(c.x, c.y, r + 0.9, r * 0.92 + 0.8, 24), BURM.brownDeep, 0.7);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.6, c.y + 0.4, 0.2, c.x, c.y, r * 1.05);
    g.addColorStop(0, P.irisLit);
    g.addColorStop(0.55, P.iris);
    g.addColorStop(1, P.irisDeep);
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      pen.hair([pt(c.x + Math.cos(a) * 1.1, c.y + Math.sin(a) * 1.1), pt(c.x + Math.cos(a) * r * 0.95, c.y + Math.sin(a) * r * 0.95)], 0.14, P.irisDeep, 0.4);
    }
    pen.fill(oval(c.x + 0.1, c.y, 0.8, r * 0.9, 16), P.pupil, 1);
    // The brow's shadow over the top of the eye.
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.3)), BURM.brownDeep, 0.65);
  });
  pen.stroke(closed(ball), 0.65, BURM.line, 1, false);
  // The brow ridge: the supraocular scale jutting over the eye, lit along its top.
  const brow = cub(pt(30.6, -7.4), pt(32.6, -10.4), pt(38.4, -10.6), pt(41, -7.8), 10);
  pen.hair(brow.map((p) => pt(p.x, p.y - 0.9)), 1.1, P.brow, 0.8);
  pen.hair(brow, 0.95, BURM.line, 1);
  pen.dot(c.x - 1.1, c.y - 1.05, 0.6, PAPER_FILL, 1);
  pen.dot(c.x + 1.15, c.y + 1.25, 0.22, PAPER_FILL, 0.6);
}

/** The markings: arrowhead, the pale stripe, the eye stripe and the wedge under the eye. */
function markings(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const arrow = arrowhead();
  pen.fill(arrow, BURM.brown, 0.97);
  pen.clipped(arrow, () => glaze(ctx, 16, -11, 22, 2.2, 0, BURM.brownLit, 0.6));
  pen.hair([...arrow.slice(arrow.length / 2)], 0.55, BURM.edge, 0.9);
  // The pale stripe between the arrowhead and the eye stripe.
  pen.hair(cub(pt(46.4, -6.4), pt(34, -10.6), pt(16, -7), pt(-8, -5.4), 12), 1.5, '#efe2b4', 0.8);
  // The eye stripe, nostril to the corner of the mouth.
  const stripe = [...cub(pt(48.4, -4.2), pt(42, -7.2), pt(29, -7.4), pt(21, -3.6), 10), ...cub(pt(21, -3.6), pt(14, -0.8), pt(6, 0.4), pt(-6, 1), 8).slice(1),
    ...cub(pt(-6, 5), pt(6, 4.8), pt(14, 3.8), pt(21, 1.2), 8), ...cub(pt(21, 1.2), pt(29, -2.8), pt(42, -2.8), pt(48.4, -2.4), 10).slice(1)];
  pen.fill(stripe, BURM.brownDeep, 0.92);
  pen.hair(stripe.slice(0, 18), 0.45, BURM.edge, 0.7);
  // The wedge under the eye, down to the lip.
  pen.fill([pt(32.4, -2.6), pt(38.6, -2.6), pt(36.8, 2.6), pt(34.4, 2.8)], BURM.brownDeep, 0.9);
}

function pits(d: Draw, gape: boolean): void {
  const rng = createRng(6201);
  for (let i = 0; i < 170; i++) {
    const x = -4 + rng() * 50;
    const y = -15 + rng() * 14;
    d.pen.hair([pt(x, y), pt(x + 0.8, y + 0.4), pt(x + 0.6, y + 1.1)], 0.15, BURM.line, 0.18);
  }
  // The upper lip scales, each with its heat pit notched into it.
  for (let x = 47.6; x > 15; x -= 3.6) {
    const y = lipY(x);
    d.pen.hair([pt(x, y), pt(x + 0.3, y - 2.8)], 0.3, BURM.line, 0.55);
    d.pen.fill(oval(x - 1.8, y - 1.25, 1.05, 0.72, 10), P.pit, 0.92);
    d.pen.dot(x - 2.1, y - 1.6, 0.22, P.lip, 0.7);
  }
  if (gape) return;
  for (let x = 33; x > 12; x -= 3.4) d.pen.fill(oval(x, 5.8 + ((33 - x) / 21) * 5.4, 0.8, 0.5, 10), P.pit, 0.75);
}

function paintSkull(d: Draw, shape: readonly Pt[], gape: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, P.top);
    g.addColorStop(0.42, P.cheek);
    g.addColorStop(0.7, P.low);
    g.addColorStop(1, P.lip);
    ctx.fillStyle = g;
    ctx.fillRect(-12, -23, 66, 46);
    glaze(ctx, 24, -8, 22, 2.4, 0.03, PAPER_FILL, 0.3);
    pen.fill([...LIP, ...shift(LIP, -2.8).reverse()], P.lip, 0.88);
    markings(d);
    if (!gape) {
      pen.fill(LOWER, P.lip, 0.9);
      pen.fill(shift(CHIN, -1.6).slice(4), P.lipDeep, 0.3);
      // The jaw angle rounds out under the cheek: a soft shade on its far side.
      glaze(ctx, 3, 15, 8, 5, 0, BURM.brownDeep, 0.3);
    }
    pits(d, gape);
  });
  // The nostril: a dark slot in a pale nasal scale near the snout's tip.
  pen.fill(oval(47.6, -3.6, 1.7, 1.25, 12), '#e6d9ae', 0.85);
  pen.stroke(closed(oval(47.6, -3.6, 1.7, 1.25, 12)), 0.3, BURM.line, 0.7, false);
  pen.fill(oval(47.9, -3.7, 0.85, 0.6, 10), P.pit, 1);
  eye(d);
}

/** The open mouth: the jaws turned apart about the hinge, the pink lining and small back-curved teeth between. */
function drawGape(d: Draw): void {
  const { pen } = d;
  const up = -0.5;
  const down = 0.55;
  const upperLip = turn(LIP, up);
  const lowerLip = turn(LIP, down);
  const inside = [...upperLip, pt(-4, 3), ...[...lowerLip].reverse()];
  pen.fill(inside, P.mouth, 1);
  pen.clipped(inside, () => {
    glaze(pen.ctx, 6, 3, 18, 8, 0, P.throat, 0.9);
    glaze(pen.ctx, 30, 6, 14, 3, 0.4, '#e6a8a0', 0.5);
  });
  for (const [lip, s] of [[upperLip, 1], [lowerLip, -1]] as const) {
    for (let i = 2; i < lip.length - 2; i += 2) {
      const p = lip[i]!;
      pen.fill([pt(p.x - 0.6, p.y), pt(p.x + 0.6, p.y), pt(p.x - 0.4, p.y + 1.6 * s)], P.tooth, 0.95);
    }
  }
  const jaw = turn(JAW, down);
  pen.fill(jaw, PAPER_FILL, 1);
  pen.clipped(jaw, () => {
    const g = pen.ctx.createLinearGradient(0, 0, 0, 30);
    g.addColorStop(0, P.lip);
    g.addColorStop(1, P.lipDeep);
    pen.ctx.fillStyle = g;
    pen.ctx.fillRect(-14, -10, 70, 50);
  });
  pen.stroke(closed(jaw), 0.75, BURM.line, 1, false);
  pen.ctx.save();
  pen.ctx.translate(HINGE.x, HINGE.y);
  pen.ctx.rotate(up);
  pen.ctx.translate(-HINGE.x, -HINGE.y);
  paintSkull(d, SKULL, true);
  pen.stroke(TOP, 0.9, BURM.line, 1);
  pen.stroke(SKULL.slice(TOP.length - 1), 0.75, BURM.line, 1);
  pen.ctx.restore();
}

function drawHead(d: Draw, pose: RockPose): void {
  const { pen } = d;
  if (pose === 'gape') drawGape(d);
  else {
    paintSkull(d, HEAD, false);
    pen.hair(LIP, 0.7, BURM.line, 1);
    pen.hair(MOUTH_BACK, 0.6, BURM.line, 0.85);
    pen.stroke(TOP, 0.9, BURM.line, 1);
    pen.stroke(CHIN, 0.75, BURM.line, 1);
  }
  dissolveBack(pen.ctx);
}

/** The back of the head melts into the neck drawn under it. */
function dissolveBack(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(-10, 0, -4, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-30, -30, 34, 60);
  ctx.restore();
}

export const ROCK_HEAD: SpriteArt<RockPose> = { frame: 130, res: 10, poses: ['shut', 'gape'], draw: drawHead };
