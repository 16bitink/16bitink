import { createRng } from '../../../src/logic/rng';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { ROCK } from '../powerline/rockArt';
import type { EyeState } from './story';

/**
 * The African rock python's head from the side, facing +x, split at the jaws
 * so they can open round a fox, laid out as gulpkrat's winderJaws are (each
 * sprite hinged at its origin, the lip along y ≈ 1, the tip at JAW_ART). The
 * powerline short's rock python head (powerline/rockHead.ts) in its paint
 * box: a long python head, flat on top, a blunt rounded snout; an olive-tan
 * ground; the dark brown spearhead over the crown edged in black, its point
 * running forward to the snout, a pale buff stripe under it; the dark
 * stripe from the nostril through the eye back to the corner of the mouth
 * and the dark wedge under the eye; cream lips notched with heat pits; a
 * dark amber eye with an upright pupil and a catchlight. Inside: a pink
 * mouth and rows of small back-curved teeth (no fangs).
 */
export const JAW_ART = 45.5;

const P = {
  top: '#c2ad7a', cheek: '#ab9562', low: '#8a774c', lip: '#e8dfbf', lipDeep: '#b0a576', pit: '#33261a', line: '#17110a',
  iris: '#7a5428', irisLit: '#b08448', irisDeep: '#2a1a0a', pupil: '#050302', brow: '#d9c793',
  mouth: '#d88a88', mouthDeep: '#8a3c40', tooth: '#f6f0e0', chinSpot: '#5a4628',
} as const;

const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -13.4), pt(-8, -15.2), pt(8, -14.6), pt(22, -12.6), 12),
  ...cub(pt(22, -12.4), pt(32, -11.4), pt(39, -9), pt(43, -6), 10).slice(1),
  ...cub(pt(43, -6), pt(46, -3.8), pt(46.6, -1), pt(45.6, 1), 8).slice(1),
  ...cub(pt(45.6, 1), pt(36, 2.2), pt(14, 3.2), pt(-22, 5), 14).slice(1),
];
const TOP_N = 31;
const EYE = pt(31.6, -5.4);
const EYE_R = 3.5;
const lipPoints = (y0: number, y1: number, n = 26, x0 = -2): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(x0 + (i / n) * (45 - x0), y0 + (y1 - y0) * (i / n)));

/** The top edge's y at x (on the skull's top run). */
function topY(x: number): number {
  const top = SKULL.slice(0, TOP_N);
  for (let i = 1; i < top.length; i++) {
    const [a, b] = [top[i - 1]!, top[i]!];
    if ((a.x - x) * (b.x - x) <= 0) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
  }
  return top[top.length - 1]!.y;
}

function eye(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = EYE;
  const r = EYE_R;
  const ball = oval(c.x, c.y, r, r * 0.92, 24);
  pen.fill(oval(c.x, c.y, r + 0.9, r * 0.92 + 0.8, 24), ROCK.brownDeep, 0.7);
  if (state !== 'open') {
    pen.fill(ball, P.cheek, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 1), pt(c.x - 1.8, c.y - 3), pt(c.x + 1.8, c.y - 3), pt(c.x + r, c.y + 1), 10)
      : cub(pt(c.x - r, c.y - 1), pt(c.x - 2, c.y + 1.2), pt(c.x + 2, c.y + 1.2), pt(c.x + r, c.y - 1), 10);
    pen.stroke(line, 1.3, P.line, 1, false);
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
    pen.fill(oval(c.x + 0.1, c.y, 0.8, r * 0.9, 16), P.pupil, 1);
    // The brow's shadow over the top of the eye.
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.3)), ROCK.brownDeep, 0.55);
  });
  pen.stroke(closed(ball), 0.65, P.line, 1, false);
  pen.dot(c.x - 1.1, c.y - 1.05, 0.7, PAPER_FILL, 1);
  pen.dot(c.x + 1.15, c.y + 1.25, 0.24, PAPER_FILL, 0.6);
}

/** The brow ridge: the supraocular scale jutting over the eye, lit along its top. */
function brow(d: Draw): void {
  const b = cub(pt(26.8, -8), pt(28.8, -10.8), pt(34.4, -11), pt(37, -8.4), 10);
  d.pen.hair(b.map((p) => pt(p.x, p.y - 0.9)), 1.1, P.brow, 0.8);
  d.pen.hair(b, 0.95, P.line, 1);
}

/** The spearhead over the crown: a point near the snout, widening back over the head. */
function spearhead(): Pt[] {
  const xs = Array.from({ length: 30 }, (_, i) => -22 + (i / 29) * 64);
  const depth = (x: number): number => 0.7 + 8.6 * Math.max(0, Math.min(1, (42 - x) / 56)) ** 0.75;
  return [...xs.map((x) => pt(x, topY(x) - 0.5)), ...[...xs].reverse().map((x) => pt(x, topY(x) + depth(x)))];
}

/** The markings: spearhead, the pale stripe, the eye stripe and the wedge under the eye. */
function markings(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const arrow = spearhead();
  pen.fill(arrow, ROCK.brown, 0.97);
  pen.clipped(arrow, () => glaze(ctx, 10, -12, 22, 2.2, 0, ROCK.brownLit, 0.6));
  pen.hair(arrow.slice(arrow.length / 2), 0.55, ROCK.edge, 0.9);
  // The pale stripe between the spearhead and the eye stripe.
  pen.hair(cub(pt(42.4, -6.4), pt(30, -9.4), pt(12, -5.6), pt(-20, -4.4), 12), 1.5, '#efe2b4', 0.8);
  // The eye stripe, nostril to the corner of the mouth.
  const stripe = [
    ...cub(pt(44.6, -4.2), pt(39, -6.8), pt(27, -7.2), pt(20, -3.8), 10), ...cub(pt(20, -3.8), pt(12, -1.4), pt(0, -0.8), pt(-20, -0.6), 8).slice(1),
    ...cub(pt(-20, 3), pt(0, 2.8), pt(12, 1.6), pt(20, 0.4), 8), ...cub(pt(20, 0.4), pt(27, -3), pt(39, -2.8), pt(44.6, -2.4), 10).slice(1),
  ];
  pen.fill(stripe, ROCK.brownDeep, 0.9);
  pen.hair(stripe.slice(0, 18), 0.45, ROCK.edge, 0.7);
  // The wedge under the eye, down to the lip.
  pen.fill([pt(28.6, -2.8), pt(34.6, -2.8), pt(33, 1.4), pt(30.4, 1.6)], ROCK.brownDeep, 0.9);
}

/** Fine scale hatching over the crown, and the lip scales each with its heat pit notched in. */
function scales(d: Draw): void {
  const rng = createRng(19201);
  for (let i = 0; i < 160; i++) {
    const x = -20 + rng() * 62;
    const y = -13 + rng() * 12;
    if (y < topY(x) + 0.6) continue;
    d.pen.hair([pt(x, y), pt(x + 0.8, y + 0.4), pt(x + 0.6, y + 1.1)], 0.15, P.line, 0.18);
  }
  // The lip scales: faint seams, a small dark heat pit in the front few.
  for (let x = 43, i = 0; x > 8; x -= 3.4 + 0.3 * (i % 2), i++) {
    const y = 1.2 + ((43 - x) / 45) * 1.4;
    d.pen.hair([pt(x, y), pt(x + 0.3, y - 2.2)], 0.2, P.line, 0.22);
    if (x > 30) d.pen.fill(oval(x - 1.7, y - 1, 0.55, 0.38, 10), P.pit, 0.45);
  }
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
    g.addColorStop(0.8, P.low);
    g.addColorStop(1, P.lip);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -20, 74, 28);
    glaze(ctx, 20, -9, 20, 2.2, 0.03, PAPER_FILL, 0.3);
    markings(d);
    // The cream lip band along the mouth.
    const lip = lipPoints(1.8, 0.8, 26, 6);
    const band = lipPoints(-0.6, -1.2, 26, 6);
    pen.fill([...band, ...[...lip].reverse()], P.lip, 0.7);
    scales(d);
    glaze(ctx, -8, -3, 12, 6, 0, ROCK.brownDeep, 0.14);
  });
  // The nostril: a dark slot in a pale nasal scale near the snout's tip.
  pen.fill(oval(43.4, -4, 1.6, 1.2, 12), '#e6d9ae', 0.85);
  pen.fill(oval(43.7, -4.1, 0.8, 0.56, 10), P.pit, 1);
  brow(d);
  eye(d, state);
  pen.stroke(SKULL.slice(0, TOP_N), 1.6, d.ink, 1);
  pen.stroke(SKULL.slice(TOP_N - 1), 1.1, d.ink, 1);
  dissolveBack(ctx);
}

export const PYTHON_UPPER: SpriteArt<EyeState> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -4), pt(10, -2.6), pt(32, -2), pt(44, -0.6), 12),
  ...cub(pt(44, -0.6), pt(45.6, 0.6), pt(45.4, 2.4), pt(42.6, 3.6), 6).slice(1),
  ...cub(pt(42.6, 3.6), pt(32, 7.2), pt(12, 9.4), pt(-22, 10), 12).slice(1),
];

/** The lower jaw: cream lip scales with their pits, dark bars between, the pale chin. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    const g = ctx.createLinearGradient(0, -3, 0, 10);
    g.addColorStop(0, P.lip);
    g.addColorStop(0.6, '#ddd3ae');
    g.addColorStop(1, P.lipDeep);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -6, 72, 18);
    glaze(ctx, -6, 9, 14, 2.4, 0, ROCK.low, 0.35);
    glaze(ctx, 26, 2, 12, 1.4, -0.05, PAPER_FILL, 0.45);
    // A rock python's chin: soft dusky bars between the lip scales, faint seams.
    for (let x = 36; x > -14; x -= 9) glaze(ctx, x, 1.4, 1.2, 3, 0.15, P.chinSpot, 0.28);
    for (let i = 0; i < 7; i++) pen.hair([pt(i * 6.4 - 2, -3), pt(i * 6.4 - 3, 0.8)], 0.26, P.line, 0.3);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.4, d.ink, 1);
  dissolveBack(ctx);
}

export const PYTHON_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pink inside each jaw with its rows of small back-curved teeth. */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(8.4, 3.4) : lipPoints(-8, -3);
  const pink = [...a, ...[...b].reverse()];
  const teeth = pose === 'roof' ? lipPoints(7.2, 3) : lipPoints(-6.6, -2.4);
  for (let i = 2; i < teeth.length - 3; i += 2) {
    const [p, q] = [teeth[i]!, teeth[i + 1]!];
    const tip = pt(p.x - 1.4, p.y + s * 1.6);
    pen.fill([p, tip, q], P.tooth, 1);
    pen.hair([p, tip, q], 0.25, P.line, 0.5);
  }
  pen.fill(pink, P.mouth, 1);
  pen.clipped(pink, () => pen.fill(pink.map((p) => pt(p.x, p.y + s * 2.4)), P.mouthDeep, 0.5));
  pen.stroke(closed(pink), 0.7, P.line, 0.9, false);
}

export const PYTHON_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };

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
