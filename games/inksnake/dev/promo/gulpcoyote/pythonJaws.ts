import { createRng } from '../../../src/logic/rng';
import { blotchShape, glaze } from '../../../src/art/snakes/cornPaint';
import { closed, cub, type Draw, oval, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import type { EyeState } from './story';

/**
 * The rock python's head from the side, facing +x, split at the jaws so they
 * can open round a coyote, laid out as gulpkrat's sidewinder jaws are (each
 * sprite hinged at its origin, the lip along y ≈ 1, the tip at JAW_ART).
 * The game's top-down python head (chapters/jungleRivalsPython.ts) turned
 * side on, in its paint box: a long, flat-topped head, hardly wider at the
 * back, a rounded snout; pale buff with the brown arrowhead on the crown
 * showing as a dark band along the top; the dark stripe through the eye
 * from the nostril to the angle of the jaw; a gold eye with its upright slit
 * pupil and a catchlight; a row of heat pits along each lip; cream lips; a
 * pink mouth with rows of small back-curved teeth.
 */
export const JAW_ART = 45.5;

/** The python's paint box (chapters/jungleRivalsPython.ts), side on. */
const S = {
  pink: '#d9b08e', grey: '#9a8c72', shadow: '#33230f', blotch: '#7d5735', blotchDeep: '#3a2412', fleck: '#4a3820',
  belly: '#ece0bc', lip: '#efe2b8', mouth: '#f0d0c6', mouthDeep: '#bb7e7e', iris: '#c8a458',
} as const;
const P = {
  crown: '#b89a6c', top: '#d3bd8e', cheek: '#c9b07e', low: '#e6d6ae', line: '#2a1d10', lipDeep: '#c6ab7a',
  irisLit: '#f2dc9c', irisDeep: '#7a5a22', pupil: '#0b0806', stripe: '#5e4026', stripeDeep: '#3a2412',
  fang: '#fbf6e8', pit: '#1c130c',
} as const;

const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -12.2), pt(-8, -13.4), pt(6, -13.2), pt(20, -12.2), 12),
  ...cub(pt(20, -12.2), pt(30, -11.6), pt(37, -10.2), pt(41.4, -7.6), 10).slice(1),
  ...cub(pt(41.4, -7.6), pt(45, -5.4), pt(46.6, -2.4), pt(45.8, 0.8), 8).slice(1),
  ...cub(pt(45.8, 0.8), pt(36, 2.2), pt(14, 3.2), pt(-22, 5), 14).slice(1),
];
const TOP_N = 31;
const EYE = pt(30.4, -6.6);
const lipPoints = (y0: number, y1: number, n = 26, x0 = -2): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(x0 + (i / n) * (45 - x0), y0 + (y1 - y0) * (i / n)));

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

/** The dark stripe through the eye, from the nostril back and down to the angle of the jaw. */
function eyeStripe(d: Draw): void {
  const spine = cub(pt(42, -5), pt(30, -6.2), pt(12, -2.6), pt(-6, 1.6), 16);
  const band = ribbon(spine, (u) => 2.4 + 1.4 * Math.sin(Math.PI * u)).shape;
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
  // The big plates on the snout, the rostral at its tip, the nostril high on the snout.
  for (const x of [34.5, 38.5]) pen.hair(cub(pt(x, -10.6), pt(x + 0.8, -8.6), pt(x + 0.6, -6.6), pt(x - 0.2, -5), 5), 0.3, P.line, 0.45);
  pen.hair(cub(pt(44.8, -4.4), pt(43.8, -2.6), pt(43.8, -0.8), pt(44.6, 0.6), 5), 0.32, P.line, 0.5);
  pen.fill(oval(42.6, -5.4, 1.05, 0.8, 12), P.line, 0.9);
  // The heat pits: a row of slots along the lip scales, deepest at the front.
  for (let i = 0; i < 5; i++) {
    const x = 42 - i * 4.4;
    const pit = oval(x, 0.1 - i * 0.06, 1.05 - i * 0.1, 0.62, 12);
    pen.fill(oval(x + 0.2, 0.3, 1.4 - i * 0.1, 0.85, 12), S.shadow, 0.35);
    pen.fill(pit, P.pit, 0.92);
  }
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
    // The brown arrowhead on the crown, seen side on: a dark band along the top, its point towards the snout.
    const arrow = [...cub(pt(-22, -13), pt(0, -14), pt(22, -13), pt(36, -11), 12), ...cub(pt(36, -11), pt(26, -9.6), pt(6, -9.4), pt(-22, -8.4), 12).slice(1)];
    pen.fill(arrow, S.blotch, 0.7);
    pen.hair(arrow.slice(13), 0.35, S.blotchDeep, 0.55);
    const blotch = blotchShape(-16, -6, 5.4, 3, 18441, { rough: 0.22, pow: 2.5, notch: 0.12, n: 40 });
    pen.fill(blotch, S.blotch, 0.45);
    pen.hair(closed(blotch), 0.3, S.blotchDeep, 0.45);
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
  eye(d, state);
  pen.stroke(SKULL.slice(0, TOP_N), 1.6, d.ink, 1);
  pen.stroke(SKULL.slice(TOP_N - 1), 1.1, d.ink, 1);
  dissolveBack(ctx);
}

export const PYTHON_UPPER: SpriteArt<EyeState> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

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

export const PYTHON_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pink inside each jaw with a row of small back-curved teeth (a python has no fangs). */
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
