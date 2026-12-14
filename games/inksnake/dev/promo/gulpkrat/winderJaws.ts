import { createRng } from '../../../src/logic/rng';
import { blotchShape, glaze } from '../../../src/art/snakes/cornPaint';
import { closed, cub, type Draw, oval, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { SIDE_PAINT } from '../../../src/art/chapters/dunesSnakePaint';
import type { EyeState } from './story';

/**
 * The sidewinder's head from the side, facing +x, split at the jaws so they
 * can open round a kangaroo rat, laid out as gulppython's cobraJaws are
 * (each sprite hinged at its origin, the lip along y ≈ 1, the tip at
 * JAW_ART). The game's top-down head (chapters/dunesSnakeHeadArt.ts) turned
 * side on, in its paint box: a pit viper's head, deep at the back where the
 * venom glands swell the jowls, flat on top, a short blunt snout; pale sand
 * cream with a soft tan blotch on the nape and the keeled scales hatched;
 * over the eye the supraocular scale standing up as a pointed HORN, lit on
 * top and throwing a shadow; the pale eye with its upright slit pupil and a
 * catchlight; the brown stripe from the eye back to the jaw's angle; the
 * heat pit between eye and nostril; cream lips; a pink mouth with the long
 * fangs swung forward.
 */
export const JAW_ART = 45.5;

const S = SIDE_PAINT;
const P = {
  crown: '#cdb38a', top: '#dcc6a0', cheek: '#d4bb92', low: '#e9dbbd', line: '#3a2a1c', lipDeep: '#c9b08a',
  irisLit: '#efe4c8', irisDeep: '#7d6a4c', pupil: '#0b0806', stripe: '#8a5f3c', stripeDeep: '#5f3e24',
  fang: '#fbf6e8', hornLit: '#fbf3dc',
} as const;

const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -13.6), pt(-10, -15.6), pt(4, -15.4), pt(18, -14.2), 12),
  ...cub(pt(18, -14.2), pt(27, -13.6), pt(34, -12.2), pt(39.6, -8.8), 10).slice(1),
  ...cub(pt(39.6, -8.8), pt(43.6, -6.4), pt(46.2, -3), pt(45.6, 0.8), 8).slice(1),
  ...cub(pt(45.6, 0.8), pt(36, 2.2), pt(14, 3.2), pt(-22, 5), 14).slice(1),
];
const TOP_N = 31;
const EYE = pt(28.6, -7.4);
const lipPoints = (y0: number, y1: number, n = 26, x0 = -2): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(x0 + (i / n) * (45 - x0), y0 + (y1 - y0) * (i / n)));

/** The horn: the supraocular scale over the eye, standing up off the brow and leaning back. */
const HORN: readonly Pt[] = [
  ...cub(pt(22.4, -13.9), pt(23.4, -16.6), pt(24.6, -19.6), pt(25.4, -22.4), 6),
  ...cub(pt(25.4, -22.4), pt(27.6, -20.4), pt(31.2, -16.2), pt(34, -12.5), 7).slice(1),
];

function eye(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = EYE;
  const r = 4.1;
  const ball = oval(c.x, c.y, r, r * 0.95, 26);
  pen.fill(oval(c.x, c.y + 0.2, r + 1.2, r * 0.95 + 1.1, 26), S.shadow, 0.45);
  if (state !== 'open') {
    pen.fill(ball, P.cheek, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 1), pt(c.x - 2, c.y - 3.4), pt(c.x + 2, c.y - 3.4), pt(c.x + r, c.y + 1), 10)
      : cub(pt(c.x - r, c.y - 1), pt(c.x - 2, c.y + 1.2), pt(c.x + 2, c.y + 1.2), pt(c.x + r, c.y - 1), 10);
    pen.stroke(line, 1.4, P.line, 1, false);
    return;
  }
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.6, c.y - 0.8, 0.3, c.x, c.y, r * 1.05);
    g.addColorStop(0, P.irisLit);
    g.addColorStop(0.55, S.iris);
    g.addColorStop(1, P.irisDeep);
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    const rng = createRng(18431);
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const q = 1.4 + rng() * 2.2;
      pen.dot(c.x + Math.cos(a) * q, c.y + Math.sin(a) * q, 0.22, P.irisDeep, 0.5);
    }
    // The upright slit pupil of a pit viper.
    pen.fill(oval(c.x + 0.2, c.y, 0.95, r * 0.86, 20), P.pupil, 1);
    // The brow's shadow over the top of the eye.
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.45)), S.shadow, 0.45);
  });
  pen.stroke(closed(ball), 0.6, P.line, 1, false);
  pen.dot(c.x - 1.5, c.y - 1.3, 0.85, PAPER_FILL, 1);
  pen.dot(c.x + 1.6, c.y + 1.6, 0.28, PAPER_FILL, 0.6);
}

/** The brown stripe from behind the eye down and back to the angle of the jaw. */
function eyeStripe(d: Draw): void {
  const spine = cub(pt(24.6, -5.6), pt(16, -3.4), pt(6, -1.2), pt(-6, 1.6), 14);
  const band = ribbon(spine, (u) => 3.4 - 0.8 * u).shape;
  d.pen.fill(band, P.stripe, 0.72);
  d.pen.clipped(band, () => d.pen.fill(band.map((p) => pt(p.x, p.y + 1.2)), P.stripeDeep, 0.4));
  d.pen.hair(spine.map((p) => pt(p.x, p.y - 1.6)), 0.25, P.line, 0.35);
}

/** The keeled scales: rows of small hatched scales over the crown and cheek, bigger plates on the snout. */
function scales(d: Draw): void {
  const { pen } = d;
  const rng = createRng(18421);
  for (let r = 0; r < 6; r++) {
    const y = -13 + r * 2.4;
    for (let c = 0; c < 22; c++) {
      const x = -18 + c * 2.4 + (r % 2) * 1.2;
      if (x > 38 - r * 1.5 || Math.hypot(x - EYE.x, y - EYE.y) < 5.6) continue;
      const j = rng();
      pen.hair(cub(pt(x - 1, y + 0.6), pt(x - 0.6, y - 0.4), pt(x + 0.6, y - 0.4), pt(x + 1, y + 0.6), 5), 0.2, P.line, 0.22 + 0.2 * j);
      if (j > 0.4) pen.hair([pt(x - 0.5, y + 0.1), pt(x + 0.5, y + 0.1)], 0.18, P.line, 0.3);
      if (j > 0.7 && y < -8) pen.hair([pt(x - 0.5, y - 0.3), pt(x + 0.3, y - 0.35)], 0.2, PAPER_FILL, 0.5);
    }
  }
  // The canthal ridge to the snout, the rostral at its tip, the nostril and the heat pit below and before the eye.
  pen.hair(cub(pt(33.4, -11.8), pt(37, -10), pt(40.6, -8.2), pt(43.4, -5.6), 6), 0.36, P.line, 0.55);
  pen.hair(cub(pt(44.6, -4.2), pt(43.6, -2.6), pt(43.6, -0.8), pt(44.4, 0.6), 5), 0.32, P.line, 0.5);
  pen.fill(oval(42, -5, 1, 0.8, 12), P.line, 0.9);
  const pit = oval(37.2, -2.6, 1.15, 0.85, 14);
  pen.fill(oval(37.4, -2.3, 1.6, 1.2, 14), S.shadow, 0.4);
  pen.fill(pit, '#1c130c', 0.95);
}

/** The horn over the eye: pale, lit on its upper facet, a dark lower facet, a shadow thrown back on the crown. */
function horn(d: Draw): void {
  const { pen } = d;
  const shape = closed(HORN);
  pen.fill(HORN.map((p) => pt(p.x - 1.6, p.y + 1.4)), S.shadow, 0.35);
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, S.horn, 0.95);
  pen.clipped(shape, () => {
    pen.fill([pt(25.4, -22.4), pt(34.4, -12.4), pt(29, -12.6)], '#b89b72', 0.6);
    pen.hair([pt(23.6, -14.4), pt(25.2, -21)], 0.6, P.hornLit, 0.9);
    for (const k of [0.3, 0.55, 0.78]) pen.hair([pt(22.4 + 3 * k, -13.9 - 8.5 * k), pt(24 + 10 * k, -13.4 - 0.4 * k)], 0.2, P.line, 0.35);
  });
  pen.stroke(HORN as Pt[], 0.9, d.ink, 1, false);
}

/** The upper jaw and skull; the lip runs along y ≈ 1. */
function drawUpper(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(SKULL, PAPER_FILL, 1);
  pen.clipped(SKULL, () => {
    const g = ctx.createLinearGradient(0, -16, 0, 5);
    g.addColorStop(0, P.crown);
    g.addColorStop(0.3, P.top);
    g.addColorStop(0.7, P.cheek);
    g.addColorStop(1, P.low);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -20, 74, 28);
    glaze(ctx, 6, -9, 14, 5, 0, S.pink, 0.22);
    glaze(ctx, -2, -1, 16, 4, 0, S.grey, 0.25);
    glaze(ctx, 16, -14, 20, 1.6, 0.02, PAPER_FILL, 0.4);
    // The nape's soft tan blotch, cut by the back of the head.
    const blotch = blotchShape(-15, -12, 6.4, 4.2, 18441, { rough: 0.22, pow: 2.5, notch: 0.12, n: 40 });
    pen.fill(blotch, S.blotch, 0.55);
    pen.hair(closed(blotch), 0.3, S.blotchDeep, 0.5);
    eyeStripe(d);
    const rng = createRng(18451);
    for (let i = 0; i < 220; i++) pen.dot(-20 + rng() * 64, -15 + rng() * 18, 0.18, S.fleck, 0.35);
    // The pale lip band, each scale's back edge inked.
    const lip = lipPoints(1.8, 0.8, 26, 8);
    const band = lipPoints(-1.6, -1.8, 26, 8);
    pen.fill([...band, ...[...lip].reverse()], S.lip, 0.92);
    pen.fill([...lipPoints(0.2, -0.4, 26, 8), ...[...lip].reverse()], P.lipDeep, 0.35);
    for (let i = 2; i < 25; i += 3) pen.hair([band[i]!, lip[i - 1]!], 0.32, P.line, 0.45);
    scales(d);
    // Light along the crown, shade under the brow and down the jowl.
    glaze(ctx, -8, -4, 12, 6, 0, S.shadow, 0.16);
  });
  horn(d);
  eye(d, state);
  pen.stroke(SKULL.slice(0, TOP_N), 1.6, d.ink, 1);
  pen.stroke(SKULL.slice(TOP_N - 1), 1.1, d.ink, 1);
  dissolveBack(ctx);
}

export const WINDER_UPPER: SpriteArt<EyeState> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -4), pt(10, -2.6), pt(32, -2), pt(44, -0.6), 12),
  ...cub(pt(44, -0.6), pt(45.6, 0.6), pt(45.4, 2.4), pt(42.6, 3.6), 6).slice(1),
  ...cub(pt(42.6, 3.6), pt(32, 7.8), pt(12, 10), pt(-22, 10.4), 12).slice(1),
];

/** The lower jaw: cream lip scales and the pale chin, a little shade along its underside. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    const g = ctx.createLinearGradient(0, -3, 0, 10);
    g.addColorStop(0, S.lip);
    g.addColorStop(0.55, S.belly);
    g.addColorStop(1, P.lipDeep);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -6, 72, 18);
    glaze(ctx, -6, 9, 14, 2.4, 0, S.grey, 0.4);
    glaze(ctx, 26, 2, 12, 1.4, -0.05, PAPER_FILL, 0.45);
    const rng = createRng(18461);
    for (let i = 0; i < 60; i++) pen.dot(-18 + rng() * 60, -1 + rng() * 10, 0.16, S.fleck, 0.3);
    for (let i = 0; i < 7; i++) pen.hair([pt(i * 6.4 - 2, -3), pt(i * 6.4 - 3, 0.8)], 0.32, P.line, 0.4);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.4, d.ink, 1);
  dissolveBack(ctx);
}

export const WINDER_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pink inside each jaw with a row of small teeth; on the roof the long hinged fangs, swung forward. */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(8.4, 3.4) : lipPoints(-8, -3);
  const pink = [...a, ...[...b].reverse()];
  const teeth = pose === 'roof' ? lipPoints(7.4, 3) : lipPoints(-6.8, -2.4);
  for (let i = 2; i < teeth.length - 6; i += 2) {
    const [p, q] = [teeth[i]!, teeth[i + 1]!];
    const tip = pt(p.x - 1.2, p.y + s * 1.8);
    pen.fill([p, tip, q], PAPER_FILL, 1);
    pen.hair([p, tip, q], 0.25, P.line, 0.5);
  }
  pen.fill(pink, S.mouth, 1);
  pen.clipped(pink, () => pen.fill(pink.map((p) => pt(p.x, p.y + s * 2.4)), S.mouthDeep, 0.55));
  pen.stroke(closed(pink), 0.7, P.line, 0.9, false);
  if (pose === 'roof') {
    const f = pt(41, 1.8);
    const fang = [...cub(pt(f.x + 1.3, f.y), pt(f.x + 0.8, f.y + 3.4), pt(f.x - 0.6, f.y + 6), pt(f.x - 2.2, f.y + 7.2), 8), pt(f.x - 0.8, f.y + 3.4), pt(f.x - 1.1, f.y)];
    pen.fill(fang, P.fang, 1);
    pen.hair(closed(fang), 0.3, P.line, 0.7);
  }
}

export const WINDER_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };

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
