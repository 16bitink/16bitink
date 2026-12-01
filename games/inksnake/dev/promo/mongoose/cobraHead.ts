import { closed, type Draw, oval, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { PAPER_FILL } from '../../../src/art/palette';
import { C } from './cobraTone';
import { glazeIn, place, through, underline, wash } from './paint';

/**
 * The cobra's head, facing right, seen a little from above so the crown
 * shows: small and rounded, the big smooth head shields (internasals,
 * prefrontals, frontal, the two parietals) edged in fine ink, the pale lip
 * plates, a round-pupilled dark eye under its brow shield with a catchlight,
 * the nostril near the blunt snout. Its own frame puts the back of the
 * skull at 0 (where it sits on the hood); the head runs to x 92.
 */

export interface HeadShapes {
  readonly skull: Pt[];
  readonly jaw: Pt[];
  readonly gape: Pt[];
}

const HINGE = pt(2, 14);

export function headShapes(mouth: number): HeadShapes {
  const open = 0.55 * mouth;
  const turn = (q: Pt): Pt => place(HINGE, open, pt(q.x - HINGE.x, q.y - HINGE.y));
  const skull = through([
    pt(-12, 8), pt(-14, -6), pt(-6, -18), pt(14, -25), pt(40, -27), pt(62, -23), pt(80, -16), pt(90, -7), pt(93, 1),
    pt(90, 7), pt(78, 10), pt(50, 12), pt(20, 13), pt(2, 12), pt(-12, 8),
  ], 4);
  const lower = through([pt(2, 12), pt(40, 13), pt(76, 11), pt(88, 8), pt(86, 14), pt(70, 19), pt(40, 23), pt(14, 23), pt(-6, 19), pt(-12, 10)], 4);
  const gape = [pt(2, 12), pt(20, 13), pt(50, 12), pt(78, 10), pt(88, 8), turn(pt(86, 9)), turn(pt(60, 12)), turn(pt(30, 13)), turn(pt(2, 13))];
  return { skull, jaw: lower.map(turn), gape };
}

/** The fang's tip with the mouth open, in the head's own frame. */
export const FANG_AT = pt(82, 21);

function eye(d: Draw, e: Pt, r: number): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(oval(e.x, e.y, r + 1.8, r + 1.5, 18), '#20160a', 1);
  const ball = oval(e.x, e.y, r, r * 0.96, 20);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(e.x - 1, e.y - 1, 0.5, e.x, e.y, r);
    g.addColorStop(0, '#1a1209');
    g.addColorStop(0.5, '#3d2810');
    g.addColorStop(0.8, C.iris);
    g.addColorStop(1, '#2a1c0c');
    ctx.fillStyle = g;
    ctx.fillRect(e.x - r - 1, e.y - r - 1, r * 2 + 2, r * 2 + 2);
    pen.fill(oval(e.x + 0.3, e.y + 0.2, r * 0.46, r * 0.46, 14), '#050302', 1);
    // The brow shield's shadow across the top of the eye.
    ctx.fillStyle = 'rgba(20, 12, 4, 0.35)';
    ctx.fillRect(e.x - r, e.y - r, r * 2, r * 0.45);
  });
  pen.stroke(closed(ball), 0.8, C.line, 1, false);
  pen.dot(e.x - r * 0.32, e.y - r * 0.34, r * 0.24, PAPER_FILL, 1);
  pen.dot(e.x + r * 0.34, e.y + r * 0.3, r * 0.09, PAPER_FILL, 0.6);
}

/** The forked black tongue, flicked out of the notch at the snout's tip. */
function tongueOut(d: Draw, tongue: number, mouth: number): void {
  if (tongue <= 0.02) return;
  const len = 44 * tongue;
  const root = pt(88, 9 + 5 * mouth);
  const fork = pt(root.x + len, root.y + 5 * tongue);
  d.pen.stroke([root, pt(root.x + len * 0.5, root.y + 1.5), fork], 2.6, C.tongue, 1, false);
  d.pen.stroke([fork, pt(fork.x + 10, fork.y - 6)], 1.6, C.tongue, 1, false);
  d.pen.stroke([fork, pt(fork.x + 10, fork.y + 5)], 1.6, C.tongue, 1, false);
}

/** Paints the head in its own frame. `inked` false skips the outline (it was drawn with the hood, as one form). */
export function paintHead(d: Draw, mouth: number, tongue: number, inked: boolean): void {
  const { pen } = d;
  const h = headShapes(mouth);
  tongueOut(d, tongue, mouth);
  if (mouth > 0.05) {
    underline(d, [h.gape], 1.2, C.line);
    pen.fill(h.gape, C.mouth, 1);
    glazeIn(d, [h.gape], pt(40, 20), 40, 9, 0, C.mouthDeep, 0.8);
  }
  if (inked) underline(d, [h.skull, h.jaw], 1.6, C.line);
  wash(d, [h.jaw], [[0, C.lip], [0.7, '#dcc794'], [1, C.lipDeep]]);
  wash(d, [h.skull], [[0, C.headLit], [0.3, C.head], [0.62, C.headDeep], [0.78, '#b9a070'], [1, C.lip]]);
  // The back of the skull runs on into the hood's top: no edge, the brown carries on.
  glazeIn(d, [h.skull, h.jaw], pt(-6, 0), 16, 22, 0, C.head, 0.9);
  // The crown in light, the cheek under the eye in shade, the pale lip plates.
  glazeIn(d, [h.skull], pt(40, -22), 34, 6, -0.05, C.light, 0.55);
  glazeIn(d, [h.skull], pt(82, -12), 9, 4, -0.4, '#ffffff', 0.4);
  glazeIn(d, [h.skull], pt(30, 2), 30, 8, 0, C.shade, 0.25);
  glazeIn(d, [h.skull], pt(52, 8), 42, 4, 0, C.lip, 0.8);
  // The canthus (where the crown turns down into the side of the face).
  pen.hair(through([pt(90, -7), pt(76, -13), pt(62, -17), pt(40, -17), pt(16, -14), pt(-2, -8)], 4), 0.9, C.line, 0.4);
  // The crown shields: internasals, prefrontals, frontal, the two big parietals.
  for (const [x, lean] of [[82, 0.4], [70, 0.3], [50, 0.15], [28, -0.05], [8, -0.25]] as const) {
    const base = pt(x, -16 + Math.abs(x - 50) * 0.04);
    pen.hair([base, pt(x + lean * 4, -21), pt(x + lean * 9, -26 + Math.abs(x - 40) * 0.05)], 0.8, C.line, 0.45);
  }
  pen.hair(through([pt(28, -20), pt(40, -21), pt(52, -20)], 3), 0.7, C.line, 0.35);
  // The lip plates, and those of the lower jaw.
  for (const x of [16, 28, 40, 51, 61, 70, 79, 86]) pen.hair([pt(x, 12), pt(x + 0.5, 6), pt(x + 1.5, 2)], 0.7, C.plate, 0.6);
  for (const x of [24, 42, 58, 72]) pen.hair([pt(x, 14 + 0.06 * (x - 24)), pt(x - 1, 20)], 0.6, C.plate, 0.45);
  // Small scales on the temple behind the eye, and the eye's little postocular plates.
  for (const [x, y] of [[30, -6], [38, -2], [22, -2], [14, 2], [28, 4], [44, 4]] as const) pen.hair([pt(x - 3, y + 2), pt(x, y - 1.5), pt(x + 3, y + 2)], 0.6, C.line, 0.25);
  pen.hair([pt(52, -12), pt(51, -4), pt(53, 2)], 0.7, C.line, 0.35);
  // The mouth's line, the nostril, the fangs when it gapes.
  pen.hair(through([pt(91, 6), pt(78, 10), pt(50, 12), pt(20, 13), pt(2, 12)], 3), 1.2, C.line, 0.85);
  pen.fill(oval(85, -3, 2.6, 2, 10), '#140c05', 1);
  if (mouth > 0.05) for (const x of [82, 77]) pen.fill([pt(x - 2, 10), pt(x + 2, 10), pt(x + 0.5, 10 + 11 * Math.min(1, mouth * 1.5))], C.fang, 1);
  if (!inked) {
    // Over the hood the head's edge is a fine line only, fading out towards the back where it joins.
    pen.hair(h.skull.slice(6, 33), 1.3, C.line, 0.75);
    pen.hair(h.jaw.slice(10, 34), 1.2, C.line, 0.6);
  }
  eye(d, pt(60, -7), 7.4);
  // The brow shield over the eye.
  pen.hair(through([pt(50, -13), pt(60, -17), pt(70, -13)], 3), 1.3, C.line, 0.5);
}

/**
 * The head on its own (the lock scene): its middle at 0, a stub of neck
 * behind it fading into the dark instead of a cut edge.
 */
export function drawLoneHead(d: Draw, mouth: number, tongue: number): void {
  const { ctx } = d.pen;
  ctx.save();
  ctx.translate(-44, 0);
  const h = headShapes(mouth);
  underline(d, [h.skull, h.jaw], 1.6, C.line);
  const stub = through([pt(4, -22), pt(-30, -24), pt(-70, -14), pt(-96, 6), pt(-92, 34), pt(-60, 38), pt(-26, 30), pt(4, 22)], 4);
  const g = ctx.createLinearGradient(-96, 0, -4, 0);
  g.addColorStop(0, 'rgba(92, 65, 32, 0)');
  g.addColorStop(0.65, 'rgba(122, 90, 46, 0.95)');
  g.addColorStop(1, C.head);
  ctx.save();
  ctx.beginPath();
  stub.forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  paintHead(d, mouth, tongue, false);
  ctx.restore();
}

/** The fang's tip for the lone head (its middle at 0). */
export const FANG_TIP = pt(FANG_AT.x - 44, FANG_AT.y);
