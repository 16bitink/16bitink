import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { FLY_PAINT } from '../../../src/art/chapters/rainforestSnakePaint';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import type { EyeState } from './story';

/**
 * The paradise flying snake's head from the side, facing +x, split at the
 * jaws so they can open round a bat: the game's head (rainforestSnakeHead.ts,
 * its paint box rainforestSnakePaint.ts) turned side on and laid out as the
 * cobra's (gulppython/cobraJaws.ts: each sprite hinged at its origin, the lip
 * along y ≈ 1, the tip at JAW_ART). Long, low and flat-topped, squared off at
 * the snout, a hollow in front of the eye (the loreal groove it sights
 * along); glossy black, every shield with a bright yellow-green middle so
 * the black shows as a net; pale yellow-green lip scales edged black; a big
 * golden eye with a ROUND pupil and a catchlight; a yellow-green throat; a
 * pale pink mouth with small rear teeth (no front fangs).
 */
export const JAW_ART = 45.5;
/** How far the skull's top rises above the lip, and the chin drops below it, at the hinge (art units). */
export const SKULL_RISE = 10.6;
export const CHIN_DROP = 8.2;

const F = FLY_PAINT;
const P = {
  crown: '#0e1411', top: '#1a2520', cheek: '#16201b', low: '#24302a', lip: F.lip, lipDeep: '#a9b85a',
  iris: F.iris, irisLit: '#ecd06a', irisDeep: '#4a3410', pupil: '#050605', line: '#060807',
} as const;

const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -9.6), pt(-8, -11.2), pt(6, -12.2), pt(18, -12.2), 12),
  ...cub(pt(18, -12.2), pt(28, -12.2), pt(36, -11), pt(41.2, -8.2), 10).slice(1),
  ...cub(pt(41.2, -8.2), pt(45, -6), pt(46.6, -2.8), pt(45.8, 0.8), 8).slice(1),
  ...cub(pt(45.8, 0.8), pt(36, 2), pt(14, 2.6), pt(-22, 3.8), 14).slice(1),
];
const TOP_N = 31;
const lipPoints = (y0: number, y1: number, n = 26): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(-2 + (i / n) * 47.4, y0 + (y1 - y0) * (i / n)));

/** The shields of the head's side and crown: x, y, half width, half height. */
const SHIELDS: readonly (readonly [number, number, number, number])[] = [
  [41.6, -5.2, 2.2, 2.4], [37.4, -8.4, 2.4, 2.0], [36.6, -4.2, 1.8, 2.2],
  [23.4, -10.2, 2.8, 1.6], [16, -10.6, 3.4, 1.5], [8, -10.4, 3.6, 1.5], [0, -10, 3.4, 1.5], [-8, -9.6, 3.2, 1.5],
  [21.6, -5.4, 2.0, 2.0], [17.6, -6.8, 2.2, 1.9], [12.6, -6.6, 2.4, 2.0], [7, -6.2, 2.4, 2.1], [1.4, -5.8, 2.4, 2.1], [-4.4, -5.4, 2.4, 2.0],
  [-10, -5.6, 2.2, 1.9], [-15, -7.2, 2.0, 1.7], [-14.4, -3.4, 2.0, 1.6], [-9, -2.4, 2.0, 1.4], [-3, -2.2, 2.2, 1.3],
  [8.4, -2.6, 2.4, 1.3], [14.4, -2.8, 2.2, 1.3],
];

function eye(d: Draw, c: Pt, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = 3.9;
  const ball = oval(c.x, c.y, r, r * 0.95, 26);
  // The brow shield over it and the hollow in front of it, in shade.
  pen.fill(oval(c.x, c.y + 0.2, r + 1.2, r * 0.95 + 1.1, 26), P.crown, 0.85);
  glaze(ctx, c.x + 5.6, c.y + 0.6, 3.4, 2.4, 0, '#000000', 0.45);
  if (state !== 'open') {
    pen.fill(ball, P.top, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 1), pt(c.x - 2, c.y - 3.2), pt(c.x + 2, c.y - 3.2), pt(c.x + r, c.y + 1), 10)
      : cub(pt(c.x - r, c.y - 1), pt(c.x - 2, c.y + 1.2), pt(c.x + 2, c.y + 1.2), pt(c.x + r, c.y - 1), 10);
    pen.stroke(line, 1.3, F.lime, 0.9, false);
    return;
  }
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.4, c.y + 0.7, 0.3, c.x, c.y, r * 1.05);
    g.addColorStop(0, P.irisLit);
    g.addColorStop(0.5, P.iris);
    g.addColorStop(1, P.irisDeep);
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      pen.hair([pt(c.x + Math.cos(a) * 1.9, c.y + Math.sin(a) * 1.9), pt(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)], 0.13, P.irisDeep, 0.4);
    }
    pen.fill(oval(c.x + 0.4, c.y + 0.1, 1.75, 1.75, 20), P.pupil, 1);
    // The lid's shade over the top of the eye.
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.45)), P.crown, 0.6);
  });
  pen.stroke(closed(ball), 0.55, P.line, 1, false);
  pen.dot(c.x - 1.3, c.y - 1.3, 0.8, PAPER_FILL, 1);
  pen.dot(c.x + 1.4, c.y + 1.5, 0.26, PAPER_FILL, 0.6);
}

/** Each shield: its yellow-green middle, the black net round it, a glint on the crown's. */
function shields(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  for (const [x, y, w, h] of SHIELDS) {
    const crown = y < -9;
    glaze(ctx, x, y, w, h, 0, crown ? F.yellow : F.lime, crown ? 0.7 : 0.55);
    glaze(ctx, x - w * 0.2, y - h * 0.25, w * 0.5, h * 0.35, 0, PAPER_FILL, crown ? 0.28 : 0.14);
  }
  // The crown's shield seams and the seams down the side, a fine black net.
  for (const pts of [
    [pt(33, -11.6), pt(32.2, -8.6), pt(33.8, -5)],
    [pt(26.8, -12.1), pt(26, -9)],
    [pt(19.6, -12.2), pt(19.2, -8.8), pt(20, -3.6)],
    [pt(12, -12.2), pt(11.6, -8.6), pt(11.2, -2)],
    [pt(4, -12), pt(4.2, -8.4), pt(4.4, -1.6)],
    [pt(-4, -11.4), pt(-3.8, -7.6)],
    [pt(-12, -10.4), pt(-12.4, -7.4), pt(-12, -2.4)],
    [pt(-18, -9.8), pt(-17.6, -5)],
    [pt(-16, -8.6), pt(2, -8.4), pt(19, -8.6)],
  ]) pen.hair(pts, 0.45, P.line, 0.7);
  // The fine net round the small scales between the shields.
  const rng = createRng(53177);
  for (let i = 0; i < 70; i++) {
    const x = -18 + rng() * 52;
    const y = -9.5 + rng() * 6.5;
    pen.hair([pt(x, y), pt(x + 0.9, y + 0.5), pt(x + 1.6, y)], 0.22, P.line, 0.55);
  }
  pen.fill(oval(43.4, -4.6, 0.95, 0.75, 12), P.line, 0.95);
}

/** The upper jaw and skull; the lip runs along y ≈ 1. */
function drawUpper(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(SKULL, PAPER_FILL, 1);
  pen.clipped(SKULL, () => {
    // The black net under it all, then each shield's bright middle washed in (as the body strip: yellower up top, greener low).
    const g = ctx.createLinearGradient(0, -13, 0, 4);
    g.addColorStop(0, '#2c3a33');
    g.addColorStop(0.22, P.top);
    g.addColorStop(0.6, P.cheek);
    g.addColorStop(1, P.low);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -16, 74, 22);
    const lime = ctx.createLinearGradient(0, -12, 0, 0);
    lime.addColorStop(0, F.yellow);
    lime.addColorStop(0.45, F.lime);
    lime.addColorStop(1, F.green);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = lime;
    ctx.fillRect(-24, -16, 74, 22);
    ctx.globalAlpha = 1;
    glaze(ctx, 6, -4, 16, 4, 0, F.greenDeep, 0.35);
    // The gloss along the crown, sharp: the scales are smooth.
    glaze(ctx, 14, -11.4, 22, 1.4, 0.01, '#9fc0a8', 0.32);
    shields(d);
    // The pale lip band, each scale's back edge inked.
    const lip = lipPoints(1.6, 0.8);
    const band = lipPoints(-2.6, -2.4);
    pen.fill([...band, ...[...lip].reverse()], P.lip, 0.94);
    pen.fill([...lipPoints(-0.4, -0.8), ...[...lip].reverse()], P.lipDeep, 0.4);
    for (let i = 2; i < 25; i += 3) pen.hair([band[i]!, lip[i - 1]!], 0.42, P.line, 0.75);
    const rng = createRng(53121);
    for (let i = 0; i < 90; i++) {
      const x = -16 + rng() * 58;
      const y = -11 + rng() * 8;
      pen.hair([pt(x, y), pt(x + 0.7, y + 0.3)], 0.12, PAPER_FILL, 0.12);
    }
  });
  eye(d, pt(30.2, -6.6), state);
  pen.stroke(SKULL.slice(0, TOP_N), 1.4, d.ink, 1);
  pen.stroke(SKULL.slice(TOP_N - 1), 1.0, d.ink, 1);
  dissolveBack(ctx);
}

export const FLY_UPPER: SpriteArt<EyeState> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -4), pt(10, -2.6), pt(32, -2), pt(44, -0.6), 12),
  ...cub(pt(44, -0.6), pt(45.6, 0.6), pt(45.4, 2.2), pt(42.6, 3.2), 6).slice(1),
  ...cub(pt(42.6, 3.2), pt(32, 6.2), pt(12, 7.6), pt(-22, 8), 12).slice(1),
];

/** The lower jaw: the pale lip scales edged black, the yellow-green throat darkening back to the neck's black. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    const g = ctx.createLinearGradient(0, -3, 0, 8);
    g.addColorStop(0, P.lip);
    g.addColorStop(0.5, F.belly);
    g.addColorStop(1, F.greenDeep);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -6, 72, 16);
    glaze(ctx, -14, 4, 12, 6, 0, P.top, 0.55);
    glaze(ctx, 26, 1.6, 12, 1.3, -0.05, PAPER_FILL, 0.4);
    for (let i = 0; i < 7; i++) pen.hair([pt(i * 6.4 - 2, -3), pt(i * 6.4 - 3, 0.8)], 0.38, P.line, 0.65);
    pen.hair(cub(pt(-20, 3.4), pt(0, 2.6), pt(24, 2.4), pt(40, 1.2), 10), 0.3, P.line, 0.35);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.3, d.ink, 1);
  dissolveBack(ctx);
}

export const FLY_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pale pink inside each jaw with a row of small teeth; its grooved fangs sit far back, out of sight. */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(8.4, 3.4) : lipPoints(-8, -3);
  const pink = [...a, ...[...b].reverse()];
  const teeth = pose === 'roof' ? lipPoints(7.4, 3) : lipPoints(-6.8, -2.4);
  for (let i = 2; i < teeth.length - 4; i += 2) {
    const [p, q] = [teeth[i]!, teeth[i + 1]!];
    const tip = pt(p.x - 1.2, p.y + s * 1.8);
    pen.fill([p, tip, q], PAPER_FILL, 1);
    pen.hair([p, tip, q], 0.22, P.line, 0.5);
  }
  pen.fill(pink, F.mouth, 1);
  pen.clipped(pink, () => pen.fill(pink.map((p) => pt(p.x, p.y + s * 2.4)), F.mouthDeep, 0.55));
  pen.stroke(closed(pink), 0.6, P.line, 0.9, false);
}

export const FLY_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };

/** The back of the skull dissolves into the neck. */
function dissolveBack(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(-24, 0, -8, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-30, -24, 22, 48);
  ctx.restore();
}
