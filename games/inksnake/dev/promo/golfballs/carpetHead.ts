import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { CARPET } from './carpetArt';

/**
 * The carpet python's head (powerline/rockHead.ts, the same python build,
 * re-marked): from the side, facing +x, for a neck 24 units deep (it meets
 * the strip at x = 0), seen a little from above so the crown shows. An
 * olive-brown ground finely mottled darker over the crown; a dark stripe
 * from behind the eye back to the jaw angle; cream lips with the heat pits
 * notched into them; a bronze eye with an upright pupil and a catchlight;
 * the jaw angles swelling the head wider than the neck. Poses: 'shut', and
 * 'gape' (the jaws thrown wide, the pink mouth showing).
 */
export type CarpetPose = 'shut' | 'gape';

const P = {
  top: '#7d6a3e', cheek: '#6c5a33', low: '#5a4a2a', lip: '#e9dfb8', lipDeep: '#b3a674', pit: '#2c2016',
  iris: '#8a6a3a', irisLit: '#c49a58', irisDeep: '#3a2812', pupil: '#050302', brow: '#a8935e', mouth: '#c47d78', throat: '#5a2a2a', tooth: '#f6f0e0',
} as const;

/** The snout tip, art units. */
export const CARPET_SNOUT: Pt = pt(50, 0);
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
const LIP: readonly Pt[] = cub(CARPET_SNOUT, pt(42, 2), pt(26, 3.6), RICTUS, 14);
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

function eye(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = pt(35.4, -5.2);
  const r = 3.4;
  const ball = oval(c.x, c.y, r, r * 0.92, 24);
  pen.fill(oval(c.x, c.y, r + 0.9, r * 0.92 + 0.8, 24), CARPET.groundDeep, 0.7);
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
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.3)), CARPET.groundDeep, 0.65);
  });
  pen.stroke(closed(ball), 0.65, CARPET.line, 1, false);
  // The brow ridge: the supraocular scale jutting over the eye, lit along its top.
  const brow = cub(pt(30.6, -7.4), pt(32.6, -10.4), pt(38.4, -10.6), pt(41, -7.8), 10);
  pen.hair(brow.map((p) => pt(p.x, p.y - 0.9)), 1.1, P.brow, 0.8);
  pen.hair(brow, 0.95, CARPET.line, 1);
  pen.dot(c.x - 1.1, c.y - 1.05, 0.6, PAPER_FILL, 1);
  pen.dot(c.x + 1.15, c.y + 1.25, 0.22, PAPER_FILL, 0.6);
}

/** The markings: fine dark mottling over the crown and cheek, pale flecks between, and the dark stripe from behind the eye to the jaw angle. */
function markings(d: Draw): void {
  const { pen } = d;
  const rng = createRng(6233);
  for (let i = 0; i < 46; i++) {
    const x = -6 + rng() * 46;
    const y = -17 + rng() * 13 + (x > 30 ? (x - 30) * 0.3 : 0);
    const r = 0.9 + rng() * 1.7;
    pen.fill(oval(x, y, r * (1 + rng() * 0.6), r * 0.7, 10), CARPET.groundDeep, 0.45 + rng() * 0.35);
  }
  for (let i = 0; i < 16; i++) {
    const x = -4 + rng() * 40;
    const y = -15 + rng() * 10;
    pen.fill(oval(x, y, 0.8 + rng() * 0.8, 0.6, 8), CARPET.pale, 0.45);
  }
  // The stripe from behind the eye to the jaw angle, edged pale above.
  const stripe = [...cub(pt(31, -4.6), pt(24, -3.6), pt(14, -1.2), pt(2, 2.2), 10), ...cub(pt(2, 6.6), pt(12, 4.4), pt(22, 1.6), pt(31, -1.4), 10)];
  pen.fill(stripe, CARPET.groundDeep, 0.9);
  pen.hair(cub(pt(31, -5.4), pt(24, -4.6), pt(14, -2.2), pt(2, 1.2), 10), 0.7, CARPET.paleLit, 0.55);
}

function pits(d: Draw, gape: boolean): void {
  const rng = createRng(6201);
  for (let i = 0; i < 170; i++) {
    const x = -4 + rng() * 50;
    const y = -15 + rng() * 14;
    d.pen.hair([pt(x, y), pt(x + 0.8, y + 0.4), pt(x + 0.6, y + 1.1)], 0.15, CARPET.line, 0.18);
  }
  // The upper lip scales, each with its heat pit notched into it.
  for (let x = 47.6; x > 15; x -= 3.6) {
    const y = lipY(x);
    d.pen.hair([pt(x, y), pt(x + 0.3, y - 2.8)], 0.3, CARPET.line, 0.55);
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
      glaze(ctx, 3, 15, 8, 5, 0, CARPET.groundDeep, 0.3);
    }
    pits(d, gape);
  });
  // The nostril: a dark slot in a pale nasal scale near the snout's tip.
  pen.fill(oval(47.6, -3.6, 1.7, 1.25, 12), '#e6d9ae', 0.85);
  pen.stroke(closed(oval(47.6, -3.6, 1.7, 1.25, 12)), 0.3, CARPET.line, 0.7, false);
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
  // The lining between the jaws, open at the front: its front edge bows back toward the throat, so what the
  // mouth closes on shows between the jaw tips.
  const front = cub(lowerLip[0]!, pt(30, 9), pt(30, -3), upperLip[0]!, 12);
  const inside = [...upperLip, pt(-4, 3), ...[...lowerLip].reverse(), ...front.slice(1)];
  pen.fill(inside, P.mouth, 1);
  pen.clipped(inside, () => {
    glaze(pen.ctx, 8, 3.5, 16, 7, 0, P.throat, 0.95);
    glaze(pen.ctx, 24, 4, 10, 3, 0.3, '#e6a8a0', 0.45);
  });
  pen.hair(front, 0.5, P.throat, 0.7);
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
  pen.stroke(closed(jaw), 0.75, CARPET.line, 1, false);
  pen.ctx.save();
  pen.ctx.translate(HINGE.x, HINGE.y);
  pen.ctx.rotate(up);
  pen.ctx.translate(-HINGE.x, -HINGE.y);
  paintSkull(d, SKULL, true);
  pen.stroke(TOP, 0.9, CARPET.line, 1);
  pen.stroke(SKULL.slice(TOP.length - 1), 0.75, CARPET.line, 1);
  pen.ctx.restore();
}

function drawHead(d: Draw, pose: CarpetPose): void {
  const { pen } = d;
  if (pose === 'gape') drawGape(d);
  else {
    paintSkull(d, HEAD, false);
    pen.hair(LIP, 0.7, CARPET.line, 1);
    pen.hair(MOUTH_BACK, 0.6, CARPET.line, 0.85);
    pen.stroke(TOP, 0.9, CARPET.line, 1);
    pen.stroke(CHIN, 0.75, CARPET.line, 1);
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

export const CARPET_HEAD: SpriteArt<CarpetPose> = { frame: 130, res: 10, poses: ['shut', 'gape'], draw: drawHead };
