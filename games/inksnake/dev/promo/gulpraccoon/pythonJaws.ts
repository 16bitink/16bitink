import { createRng } from '../../../src/logic/rng';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { BURM } from '../deer/burmeseArt';
import type { EyeState } from './story';

/**
 * The Burmese python's head from the side, facing +x, split at the jaws so
 * they can open round a raccoon, laid out as gulpkrat's winderJaws (each
 * sprite hinged at its origin, the lip along y ≈ 1, the tip at JAW_ART).
 * The deer short's painted Burmese head (deer/burmeseHead.ts) stretched to
 * this frame: long, flat-topped, a rounded snout; the dark brown arrowhead
 * over the crown edged in black, its point running forward to the snout; a
 * pale buff stripe under it; the dark stripe from the nostril through the
 * eye back to the corner of the mouth; the dark wedge under the eye; cream
 * lips with heat pits notched into them; an amber eye with an upright
 * pupil and a catchlight; a pink mouth with rows of small back-curved
 * teeth (no fangs: pythons aren't venomous).
 */
export const JAW_ART = 45.5;

const P = {
  top: '#d6b57a', cheek: '#c39d62', low: '#a7854f', lip: '#ecdcaa', lipDeep: '#b9a56a', pit: '#3a2a16', chin: '#e6d4a2',
  iris: '#c9862e', irisLit: '#ecbd62', irisDeep: '#5e3514', pupil: '#0c0806', pale: '#f0dcae',
  mouth: '#e7a9a2', mouthDeep: '#a85c5c', tooth: '#f6f0e0',
} as const;

const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -12.6), pt(-6, -13.4), pt(12, -13.4), pt(26, -12.2), 12),
  ...cub(pt(26, -12.2), pt(34, -11.4), pt(40, -9.4), pt(43.8, -6.4), 10).slice(1),
  ...cub(pt(43.8, -6.4), pt(46.4, -4.2), pt(46.8, -1.2), pt(45.6, 0.9), 8).slice(1),
  ...cub(pt(45.6, 0.9), pt(36, 2.2), pt(14, 3.2), pt(-22, 4.8), 14).slice(1),
];
const TOP_N = 31;
const TOP = SKULL.slice(0, TOP_N);
const EYE = pt(33.4, -5.4);
const EYE_R = 3.5;
const lipPoints = (y0: number, y1: number, n = 26, x0 = -2): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(x0 + (i / n) * (45 - x0), y0 + (y1 - y0) * (i / n)));

/** The arrowhead over the crown: a point near the snout, widening back over the head. */
function arrowhead(): Pt[] {
  const top = TOP.filter((p) => p.x <= 42);
  const depth = (x: number): number => 0.6 + 7.6 * Math.max(0, Math.min(1, (42 - x) / 58)) ** 0.75;
  return [...top, ...[...top].reverse().map((p) => pt(p.x, p.y + depth(p.x)))];
}

function eye(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = EYE;
  const r = EYE_R;
  const ball = oval(c.x, c.y, r, r * 0.92, 24);
  pen.fill(oval(c.x, c.y, r + 1, r * 0.92 + 0.9, 24), BURM.brownDeep, 0.75);
  if (state !== 'open') {
    pen.fill(ball, P.cheek, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 1), pt(c.x - 2, c.y - 3.2), pt(c.x + 2, c.y - 3.2), pt(c.x + r, c.y + 1), 10)
      : cub(pt(c.x - r, c.y - 1), pt(c.x - 2, c.y + 1.2), pt(c.x + 2, c.y + 1.2), pt(c.x + r, c.y - 1), 10);
    pen.stroke(line, 1.3, BURM.line, 1, false);
    return;
  }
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
    pen.fill(oval(c.x + 0.1, c.y, 0.75, r * 0.86, 16), P.pupil, 1);
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.45)), BURM.brownDeep, 0.5);
  });
  pen.stroke(closed(ball), 0.55, BURM.line, 1, false);
  pen.dot(c.x - 1.2, c.y - 1.1, 0.7, PAPER_FILL, 1);
  pen.dot(c.x + 1.2, c.y + 1.3, 0.24, PAPER_FILL, 0.6);
}

/** The arrowhead, the pale stripe, the eye stripe and the wedge under the eye. */
function markings(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const arrow = arrowhead();
  pen.fill(arrow, BURM.brown, 0.97);
  pen.clipped(arrow, () => glaze(ctx, 10, -11.6, 26, 2.2, 0, BURM.brownLit, 0.6));
  pen.hair(arrow.slice(arrow.length / 2), 0.55, BURM.edge, 0.9);
  pen.hair(cub(pt(43, -6), pt(30, -8.8), pt(10, -5.2), pt(-20, -3.6), 14), 1.4, P.pale, 0.6);
  const stripe = [
    ...cub(pt(45.4, -3.4), pt(40, -5.6), pt(28, -6), pt(20, -2.6), 10), ...cub(pt(20, -2.6), pt(12, 0), pt(2, 1), pt(-14, 1.8), 8).slice(1),
    ...cub(pt(-14, 3.8), pt(2, 3.2), pt(12, 2.4), pt(20, 0.4), 8), ...cub(pt(20, 0.4), pt(28, -2.4), pt(40, -2.4), pt(45.4, -1.8), 10).slice(1),
  ];
  pen.fill(stripe, BURM.brownDeep, 0.92);
  pen.hair(stripe.slice(0, 18), 0.45, BURM.edge, 0.7);
  pen.fill([pt(30.6, -2.6), pt(36.4, -2.6), pt(34.4, 1.6), pt(32.4, 1.7)], BURM.brownDeep, 0.9);
}

/** Fine scale hatching over the crown and cheek, and the heat pits notched into the front lip scales. */
function scalesAndPits(d: Draw): void {
  const rng = createRng(6211);
  for (let i = 0; i < 190; i++) {
    const x = -18 + rng() * 60;
    const y = -12 + rng() * 12;
    d.pen.hair([pt(x, y), pt(x + 0.8, y + 0.4), pt(x + 0.6, y + 1.1)], 0.15, BURM.line, 0.18);
  }
  for (let x = 44; x > 26; x -= 3.2) d.pen.fill(oval(x, 0.2 - ((44 - x) / 18) * 0.4, 0.8, 0.48, 10), P.pit, 0.8);
  d.pen.fill(oval(43.6, -3.6, 0.9, 0.7, 12), BURM.line, 0.95);
}

/** The upper jaw and skull; the lip runs along y ≈ 1. */
function drawUpper(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(SKULL, PAPER_FILL, 1);
  pen.clipped(SKULL, () => {
    const g = ctx.createLinearGradient(0, -14, 0, 5);
    g.addColorStop(0, P.top);
    g.addColorStop(0.45, P.cheek);
    g.addColorStop(0.75, P.low);
    g.addColorStop(1, P.lip);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -20, 74, 28);
    glaze(ctx, 22, -9, 22, 2.4, 0.03, PAPER_FILL, 0.3);
    const lip = lipPoints(1.8, 0.8, 26, -14);
    const band = lipPoints(-1.4, -1.6, 26, -14);
    pen.fill([...band, ...[...lip].reverse()], P.lip, 0.9);
    markings(d);
    for (let i = 2; i < 25; i += 3) pen.hair([band[i]!, lip[i - 1]!], 0.3, BURM.line, 0.4);
    scalesAndPits(d);
    glaze(ctx, -8, -3, 12, 6, 0, BURM.deep, 0.14);
  });
  eye(d, state);
  pen.stroke(TOP, 1.6, d.ink, 1);
  pen.stroke(SKULL.slice(TOP_N - 1), 1.1, d.ink, 1);
  dissolveBack(ctx);
}

export const PY_UPPER: SpriteArt<EyeState> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -4), pt(10, -2.6), pt(32, -2), pt(44, -0.6), 12),
  ...cub(pt(44, -0.6), pt(45.8, 0.6), pt(45.4, 2.4), pt(42.4, 3.4), 6).slice(1),
  ...cub(pt(42.4, 3.4), pt(32, 7.4), pt(12, 9.6), pt(-22, 10), 12).slice(1),
];

/** The lower jaw: cream lip scales with the heat pits along the back of them, the pale chin, shade along its underside. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    const g = ctx.createLinearGradient(0, -3, 0, 10);
    g.addColorStop(0, P.lip);
    g.addColorStop(0.55, P.chin);
    g.addColorStop(1, P.lipDeep);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -6, 72, 18);
    glaze(ctx, -6, 9, 14, 2.4, 0, BURM.low, 0.4);
    glaze(ctx, 26, 2, 12, 1.4, -0.05, PAPER_FILL, 0.45);
    // The stripe from the eye ends on the jaw's angle, under the corner of the mouth.
    pen.fill([...cub(pt(-22, -3.8), pt(-12, -3.4), pt(-2, -3), pt(6, -2.6), 8), ...cub(pt(6, -0.2), pt(-2, 1.4), pt(-12, 2.2), pt(-22, 2.8), 8)], BURM.brownDeep, 0.55);
    for (let x = 30; x > 8; x -= 3.4) pen.fill(oval(x, -0.6 + ((30 - x) / 22) * 0.6, 0.75, 0.45, 10), P.pit, 0.7);
    for (let i = 0; i < 7; i++) pen.hair([pt(i * 6.4 - 2, -3), pt(i * 6.4 - 3, 0.8)], 0.3, BURM.line, 0.35);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.4, d.ink, 1);
  dissolveBack(ctx);
}

export const PY_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pink inside each jaw with a row of small back-curved teeth. */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(8.4, 3.4) : lipPoints(-8, -3);
  const pink = [...a, ...[...b].reverse()];
  const teeth = pose === 'roof' ? lipPoints(7.4, 3) : lipPoints(-6.8, -2.4);
  for (let i = 2; i < teeth.length - 2; i += 2) {
    const [p, q] = [teeth[i]!, teeth[i + 1]!];
    const tip = pt(p.x - 1.4, p.y + s * 1.6);
    pen.fill([p, tip, q], P.tooth, 1);
    pen.hair([p, tip, q], 0.25, BURM.line, 0.45);
  }
  pen.fill(pink, P.mouth, 1);
  pen.clipped(pink, () => pen.fill(pink.map((p) => pt(p.x, p.y + s * 2.4)), P.mouthDeep, 0.55));
  pen.stroke(closed(pink), 0.7, BURM.line, 0.9, false);
}

export const PY_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };

/** The back of the skull dissolves into the neck. */
function dissolveBack(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(-24, 0, -8, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-30, -26, 22, 52);
  ctx.restore();
}
