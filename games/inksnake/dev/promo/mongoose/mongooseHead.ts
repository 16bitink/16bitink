import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { PAPER_FILL } from '../../../src/art/palette';
import { grizzle, mottle, tufts } from './coat';
import { glazeIn, place, through, underline, wash } from './paint';

/**
 * The Indian grey mongoose's head, side on, facing right: a rounded skull
 * with a gentle stop, a long tapering muzzle tinged reddish-brown, the dark
 * nose leather just past the lip, small rounded ears set low on the side of
 * the head, and the amber-red eye with its long horizontal pupil, dark
 * rimmed, a catchlight in it. Its own frame: the skull's middle at 0.
 */

export const H = {
  line: '#211b16', face: '#7a6f5f', crown: '#61584b', muzzle: '#94694a', cheek: '#b1a48c',
  nose: '#2b1e1b', noseLit: '#6e504a', rim: '#221a15',
  mouth: '#6e2a30', mouthDeep: '#3a1216', tooth: '#f6f0e2',
} as const;

export interface HeadPose {
  readonly jaw: number;
  readonly lid: number;
  readonly ears: number;
}

interface Shapes {
  readonly skull: Pt[];
  readonly jaw: Pt[];
  readonly gape: Pt[];
}

const HINGE = pt(-4, 16);

function shapes(jaw: number): Shapes {
  const open = 0.62 * jaw;
  const turn = (q: Pt): Pt => place(HINGE, open, pt(q.x - HINGE.x, q.y - HINGE.y));
  const skull = through([
    pt(-44, 8), pt(-46, -12), pt(-34, -30), pt(-10, -38), pt(12, -34), pt(28, -24), pt(46, -14), pt(62, -6), pt(70, 0),
    pt(70, 7), pt(62, 12), pt(44, 15), pt(22, 17), pt(2, 18), pt(-20, 22), pt(-38, 22), pt(-44, 8),
  ], 4);
  const lower = through([pt(-6, 16), pt(20, 17), pt(42, 16), pt(58, 14), pt(57, 20), pt(44, 24), pt(24, 27), pt(4, 30), pt(-14, 29), pt(-22, 22)], 4);
  const gape = [pt(-6, 17), pt(22, 17), pt(44, 15), pt(60, 13), turn(pt(58, 14)), turn(pt(40, 16)), turn(pt(16, 17)), turn(pt(-6, 17))];
  return { skull, jaw: lower.map(turn), gape };
}

/** The skull's outline placed at `at`, turned by `tilt` (for the one outline round body and head). */
export function skullAt(at: Pt, tilt: number, jaw: number): Pt[] {
  return shapes(jaw).skull.map((q) => place(at, tilt, q));
}

/** The middle of the mouth, between the jaws, in the head's frame. */
export const MOUTH = (jaw: number): Pt => pt(36, 15 + 6 * jaw);

function eye(d: Draw, c: Pt, r: number, lid: number): void {
  const { pen } = d;
  const { ctx } = pen;
  if (lid > 0.85) {
    // Shut in a wink: the lids meet in an arc bowed up, a crease under it where the cheek pushes up.
    pen.fill(oval(c.x, c.y + 1, r + 2, r * 0.55, 16), H.face, 1);
    pen.stroke(cub(pt(c.x - r - 3, c.y + 2), pt(c.x - r * 0.5, c.y - r * 0.75), pt(c.x + r * 0.5, c.y - r * 0.75), pt(c.x + r + 3, c.y + 2), 10), 2.6, H.line, 1, false);
    pen.hair(cub(pt(c.x - r * 0.8, c.y + r * 0.7), pt(c.x - 2, c.y + r * 1.1), pt(c.x + 3, c.y + r * 1.1), pt(c.x + r * 0.9, c.y + r * 0.6), 8), 1.1, H.line, 0.6);
    return;
  }
  // The bare dark skin round the eye, the amber-red iris, the long horizontal pupil, the catchlight.
  pen.fill(oval(c.x + 0.5, c.y, r + 3, r * 0.84 + 2.6, 20), H.rim, 1);
  const ball = oval(c.x, c.y, r, r * 0.84, 22);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x, c.y + 1, 0.4, c.x, c.y, r);
    g.addColorStop(0, '#f3b24c');
    g.addColorStop(0.45, '#de8a32');
    g.addColorStop(0.8, '#b45a20');
    g.addColorStop(1, '#5a2a0c');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    ctx.fillStyle = '#080605';
    ctx.beginPath();
    ctx.roundRect(c.x - r * 0.62, c.y - r * 0.17, r * 1.24, r * 0.34, r * 0.17);
    ctx.fill();
    // The upper lid's shadow; lowered when wary.
    const top = c.y - r + lid * r * 1.1;
    if (lid > 0.05) pen.fill([pt(c.x - r - 1, c.y - r - 2), pt(c.x + r + 1, c.y - r - 2), pt(c.x + r + 1, top + 1.5), pt(c.x - r - 1, top - 0.5)], H.rim, 1);
    ctx.fillStyle = 'rgba(30,20,10,0.35)';
    ctx.fillRect(c.x - r, top, r * 2, r * 0.32);
  });
  pen.stroke(closed(ball), 0.9, H.line, 1, false);
  pen.dot(c.x - r * 0.32, c.y - r * 0.3 + lid * r * 0.6, r * 0.22, PAPER_FILL, 1);
  pen.dot(c.x + r * 0.38, c.y + r * 0.3, r * 0.09, PAPER_FILL, 0.6);
}

/** A small rounded ear, low on the side of the head, half sunk in the fur. */
function ear(d: Draw, at: Pt, ears: number): void {
  const a = -0.15 - 0.9 * ears;
  const shape = through([place(at, a, pt(-13, 6)), place(at, a, pt(-13, -6)), place(at, a, pt(-3, -14)), place(at, a, pt(9, -10)), place(at, a, pt(13, 4))], 3);
  underline(d, [shape], 1.2, H.line);
  wash(d, [shape], [[0, '#6c6253'], [1, '#463e34']]);
  const inner = through([place(at, a, pt(-8, 3)), place(at, a, pt(-6, -6)), place(at, a, pt(2, -9)), place(at, a, pt(8, 1))], 3);
  d.pen.fill(inner, '#8c6c5e', 0.75);
  d.pen.hair(inner, 0.8, H.line, 0.5);
  tufts(d, shape.slice(0, 6), 1, 31, 6, a - Math.PI / 2 - 0.4, ['#cfc4ae', '#5a5246'], 0.9);
}

/** The head at `at`, turned by `tilt`. `upper` draws only the skull and upper jaw (over a snake held in the bite); `under` only the lower jaw. */
export function paintHead(d: Draw, at: Pt, tilt: number, p: HeadPose, seed: number, part: 'all' | 'under' | 'upper' = 'all'): void {
  const { pen } = d;
  const { ctx } = pen;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(tilt);
  const h = shapes(p.jaw);
  if (part !== 'upper') {
    if (p.jaw > 0.05) {
      underline(d, [h.gape], 1.2, H.line);
      pen.fill(h.gape, H.mouth, 1);
      glazeIn(d, [h.gape], pt(20, 24), 34, 8, 0, H.mouthDeep, 0.9);
      const lower = h.jaw.slice(2, 22);
      lower.forEach((q, i) => i % 4 === 0 && pen.fill([pt(q.x - 2, q.y), pt(q.x, q.y - 4 - (i === 16 ? 5 : 0)), pt(q.x + 2, q.y)], H.tooth, 1));
    }
    underline(d, [h.jaw], 1.4, H.line);
    wash(d, [h.jaw], [[0, H.cheek], [1, '#7d705c']]);
    grizzle(d, [h.jaw], seed + 7, () => Math.PI - 0.1, 70, 0.5);
    if (part === 'under') {
      ctx.restore();
      return;
    }
  }
  if (part === 'upper') underline(d, [h.skull], 1.6, H.line);
  wash(d, [h.skull], [[0, H.crown], [0.5, H.face], [0.85, '#9b8f7a'], [1, H.cheek]]);
  glazeIn(d, [h.skull], pt(-44, -4), 14, 30, 0, '#6e6555', 0.8);
  mottle(d, [h.skull], 12, seed, 16, ['#857055', '#5a5145', '#a39784'], 0.25);
  // The muzzle reddish-brown, darkest near the nose; the cheek and chin paler.
  glazeIn(d, [h.skull], pt(52, 2), 26, 14, 0.2, H.muzzle, 0.75);
  glazeIn(d, [h.skull], pt(62, 4), 10, 8, 0, '#6f4630', 0.6);
  glazeIn(d, [h.skull], pt(0, 12), 34, 9, 0, '#cfc4ae', 0.45);
  glazeIn(d, [h.skull], pt(-14, -26), 30, 9, -0.2, '#f3ead6', 0.2);
  grizzle(d, [h.skull], seed + 3, (x) => Math.PI + (x > 30 ? 0.02 : 0.18), 420, 0.55);
  // The nose leather: dark, lit on top, a nostril; then the lip line back from it.
  const nose = through([pt(62, -2), pt(68, -6), pt(75, -3), pt(76, 4), pt(70, 9), pt(63, 7)], 3);
  pen.fill(nose, H.nose, 1);
  glazeIn(d, [nose], pt(69, -2), 5, 3, 0, H.noseLit, 0.9);
  pen.stroke(closed(nose), 0.9, H.line, 1, false);
  pen.dot(72, 3, 1.7, '#0e0908', 1);
  pen.hair(cub(pt(64, 11), pt(50, 15), pt(30, 16), pt(4, 17), 8), 1.3, H.line, 0.9);
  if (p.lid > 0.85) pen.stroke(cub(pt(10, 17), pt(4, 17), pt(0, 14), pt(-2, 9), 6), 1.6, H.line, 0.9, false);
  if (p.jaw > 0.05) {
    [pt(58, 13), pt(50, 15), pt(42, 15.5), pt(34, 16)].forEach((q, i) => pen.fill([pt(q.x - 2.2, q.y - 1), pt(q.x, q.y + 5 + (i === 1 ? 5 : 0)), pt(q.x + 2.2, q.y - 1)], H.tooth, 1));
  }
  // Whiskers, few and fine.
  for (let i = 0; i < 5; i++) pen.hair([pt(54, 6 + i * 2), pt(72 + i * 3, 8 + i * 5), pt(88 + i * 4, 10 + i * 9)], 0.55, i % 2 ? '#2a231c' : '#e6dcc8', 0.6);
  eye(d, pt(22, -10), 9.5, p.lid);
  pen.hair(through([pt(10, -19), pt(22, -22), pt(34, -18)], 3), 1, H.line, 0.35);
  ear(d, pt(-24, -20), p.ears);
  tufts(d, h.skull.slice(2, 22), 2, seed + 9, 6, Math.PI + 0.3, ['#8a806f', '#5a5246', '#e6dcc8'], 0.9);
  ctx.restore();
}
