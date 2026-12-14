import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { KING_PAINT } from '../../../src/art/chapters/dunesRivalPaint';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import type { EyeState } from './story';

/**
 * The California kingsnake's head from the side, facing +x, split at the
 * jaws so they can open round a rattlesnake: the game's top-down head
 * (chapters/dunesRivalHead.ts) walked round to the camera with its paint box
 * (KING_PAINT), laid out as the cobra short's jaws are (gulppython/
 * cobraJaws.ts: each sprite hinged at its origin, the lip along y ≈ 1, the
 * tip at JAW_ART). A colubrid's neat head, hardly deeper than the neck,
 * rounded at the snout: glossy black-brown with a blue-white sheen on the
 * crown, the big plates' edges picked out pale, the snout freckled cream,
 * the cream lip scales each barred black at its suture, a small dark eye
 * with a round pupil and a catchlight, a cream chin, a pink mouth with
 * small teeth and no fangs (kingsnakes have none).
 */
export const JAW_ART = 45.5;

const K = KING_PAINT;
const P = {
  crown: '#4a433f', top: '#302824', cheek: K.black, low: '#1a1412', line: '#0c0908',
  lip: K.lip, lipDeep: K.creamShade, plate: '#bdb4a2', chin: '#eee4cc', chinDeep: '#b9ab88',
  iris: '#4a3626', irisLit: '#8a6c50', irisDeep: '#120c08', pupil: '#050303', ring: '#6a5e52',
  mouth: '#f0cccc', mouthDeep: K.mouthDeep, bar: '#3a2e28',
} as const;

/**
 * A colubrid's skull: the crown domed over the temples and highest just
 * behind the eye, a brow over the eye, the snout tapering to a blunt rounded
 * tip; the mouth line runs straight from the tip, then curves up at its
 * corner behind the eye, and the cheek swells below it into the neck.
 */
const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -12.8), pt(-15, -15.4), pt(-5, -17), pt(7, -17.2), 12),
  ...cub(pt(7, -17.2), pt(17, -17.4), pt(25, -15.6), pt(32, -12.6), 10).slice(1),
  ...cub(pt(32, -12.6), pt(37.6, -10.2), pt(42, -7.6), pt(44.6, -4.8), 8).slice(1),
  ...cub(pt(44.6, -4.8), pt(46.6, -2.6), pt(46.6, -0.2), pt(45, 1.1), 6).slice(1),
];
const MOUTH_LINE: readonly Pt[] = [
  ...cub(pt(45, 1.1), pt(34, 1.6), pt(16, 1.8), pt(5, 1.4), 12),
  ...cub(pt(5, 1.4), pt(0, 1.2), pt(-3, -1.2), pt(-7, -2.6), 8).slice(1),
  ...cub(pt(-7, -2.6), pt(-12, -3.8), pt(-17, 0.6), pt(-22, 3.8), 8).slice(1),
];
const SKULL_ALL: readonly Pt[] = [...SKULL, ...MOUTH_LINE.slice(1)];
/** The mouth line's height at `x` (it runs back from the tip without turning). */
function lipY(x: number): number {
  for (let i = 1; i < MOUTH_LINE.length; i++) {
    const [a, b] = [MOUTH_LINE[i - 1]!, MOUTH_LINE[i]!];
    if (x <= a.x && x >= b.x) return a.y + ((b.y - a.y) * (a.x - x)) / (a.x - b.x || 1);
  }
  return x > MOUTH_LINE[0]!.x ? MOUTH_LINE[0]!.y : MOUTH_LINE[MOUTH_LINE.length - 1]!.y;
}
const lipPoints = (y0: number, y1: number, n = 26): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(-2 + (i / n) * 47, y0 + (y1 - y0) * (i / n)));
/** Points `rise` above the mouth line from x0 to x1 (its scales' band follows it up into the corner). */
const alongLip = (rise: number, x0 = -6, x1 = 45, n = 30): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / n;
  return pt(x, lipY(x) - rise);
});

/** A small dark eye: black-brown iris round a round pupil, ringed a little paler, a catchlight; or a pale lid line. */
function eye(d: Draw, c: Pt, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = 3.7;
  const ball = oval(c.x, c.y, r, r * 0.94, 26);
  pen.fill(oval(c.x, c.y + 0.1, r + 1, r * 0.94 + 0.9, 26), P.ring, 0.55);
  if (state !== 'open') {
    pen.fill(ball, P.top, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 1), pt(c.x - 2, c.y - 3), pt(c.x + 2, c.y - 3), pt(c.x + r, c.y + 1), 10)
      : cub(pt(c.x - r, c.y - 1), pt(c.x - 2, c.y + 1.2), pt(c.x + 2, c.y + 1.2), pt(c.x + r, c.y - 1), 10);
    pen.stroke(line, 1.3, P.plate, 1, false);
    return;
  }
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.6, c.y + 0.7, 0.3, c.x, c.y, r * 1.05);
    g.addColorStop(0, P.irisLit);
    g.addColorStop(0.5, P.iris);
    g.addColorStop(1, P.irisDeep);
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      pen.hair([pt(c.x + Math.cos(a) * 1.8, c.y + Math.sin(a) * 1.8), pt(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)], 0.14, P.irisDeep, 0.4);
    }
    pen.fill(oval(c.x + 0.3, c.y + 0.1, 1.7, 1.7, 20), P.pupil, 1);
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.5)), K.shadow, 0.45);
  });
  pen.stroke(closed(ball), 0.6, P.line, 1, false);
  pen.dot(c.x - 1.3, c.y - 1.2, 0.8, PAPER_FILL, 1);
  pen.dot(c.x + 1.3, c.y + 1.4, 0.26, PAPER_FILL, 0.6);
}

/** The crown's big plates along the top and round the eye, picked out in pale line, the nostril. */
function plates(d: Draw): void {
  const { pen } = d;
  for (const [x0, x1, y] of [[-8, -4, -16.4], [3, 6, -17.2], [15, 17.5, -17.2], [29, 30.8, -13.8], [37.6, 38.6, -9.8]] as const) {
    pen.hair(cub(pt(x0, y + 0.2), pt(x0 + 0.6, y + 2.4), pt(x1 - 0.4, y + 3.6), pt(x1, y + 4.4), 6), 0.4, P.plate, 0.5);
  }
  pen.hair(cub(pt(-12, -14.4), pt(-4, -13.8), pt(6, -14.2), pt(16, -14.6), 10), 0.32, P.plate, 0.35);
  for (const pts of [
    [pt(22.2, -8.4), pt(21, -5.4), pt(21.4, -2.4)],
    [pt(17.4, -12.6), pt(15, -7), pt(14, -1.6)],
    [pt(6, -14), pt(4, -8), pt(2.6, -2.4)],
    [pt(15, -7), pt(9, -7.2), pt(4.6, -8)],
    [pt(33.4, -11.6), pt(32.6, -7.4), pt(33.6, -3.6)],
  ]) pen.hair(pts, 0.34, P.plate, 0.42);
  pen.fill(oval(41.6, -4.2, 1, 0.8, 12), P.line, 0.95);
  pen.dot(41.3, -4.5, 0.3, K.cream, 0.6);
}

/** The upper jaw and skull; the lip runs along y ≈ 1. */
function drawUpper(d: Draw, state: EyeState): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(SKULL_ALL, PAPER_FILL, 1);
  pen.clipped(SKULL_ALL, () => {
    const g = ctx.createLinearGradient(0, -17.5, 0, 4);
    g.addColorStop(0, P.crown);
    g.addColorStop(0.28, P.top);
    g.addColorStop(0.7, P.cheek);
    g.addColorStop(1, P.low);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -20, 74, 26);
    glaze(ctx, 12, -15.4, 20, 1.8, 0.02, K.sheen, 0.4);
    glaze(ctx, 37, -9.6, 5, 1.4, 0.6, K.sheen, 0.35);
    glaze(ctx, 0, -7, 12, 5, 0, '#3b2a22', 0.35);
    // The cheek's swell behind the mouth's corner, caught by the light.
    glaze(ctx, -9, -4, 8, 3.4, 0.2, K.sheen, 0.16);
    // The cream freckles on the snout.
    const rng = createRng(33171);
    for (let i = 0; i < 40; i++) {
      const x = 31 + rng() * 12;
      const y = -10.6 + rng() * 8.6;
      pen.dot(x, y, 0.2 + rng() * 0.3, K.cream, 0.25 + rng() * 0.35);
    }
    // The cream lip scales follow the mouth line up into its corner, a little dulled, their sutures shaded softly and unevenly.
    const lip = alongLip(-1.2);
    // The band's top edge scallops scale by scale, deepest under the eye, thinning into the corner.
    const band = alongLip(3).map((p, i) => pt(p.x, p.y - 0.7 * Math.abs(Math.sin(i * 1.05)) - (p.x > 18 && p.x < 34 ? 0.6 : 0) + (p.x < 2 ? (2 - p.x) * 0.2 : 0)));
    pen.fill([...band, ...[...lip].reverse()], P.lip, 0.8);
    pen.fill([...alongLip(0.8), ...[...lip].reverse()], P.lipDeep, 0.3);
    const bars = createRng(5521);
    for (let x = -1.5; x < 43; x += 3.4 + bars() * 2.6) {
      const [a, b] = [pt(x, lipY(x) - 3.4), pt(x - 0.5, lipY(x) + 0.6)];
      const reach = 0.45 + bars() * 0.55;
      pen.hair([a, pt(a.x + (b.x - a.x) * reach, a.y + (b.y - a.y) * reach)], 0.35 + bars() * 0.65, P.bar, 0.32 + bars() * 0.16);
    }
    for (let i = 0; i < 120; i++) {
      const x = -16 + rng() * 58;
      const y = -13 + rng() * 9;
      pen.hair([pt(x, y), pt(x + 0.8, y + 0.4), pt(x + 0.6, y + 1.1)], 0.14, '#8a8078', 0.2);
    }
    plates(d);
  });
  eye(d, pt(27, -8.2), state);
  pen.stroke(SKULL, 1.6, d.ink, 1);
  pen.stroke(MOUTH_LINE, 1.1, d.ink, 1);
  dissolveBack(ctx);
}

export const KING_UPPER: SpriteArt<EyeState> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

/** The lower jaw: slim at the front, deepening back to the cheek's swell under the mouth's corner, then into the neck. */
const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -5.6), pt(-14, -6.6), pt(-8, -7), pt(-4, -5), 6),
  ...cub(pt(-4, -5), pt(0, -2.8), pt(8, -1.8), pt(20, -1.4), 8).slice(1),
  ...cub(pt(20, -1.4), pt(32, -1.1), pt(40, -1), pt(44, -0.6), 8).slice(1),
  ...cub(pt(44, -0.6), pt(45.6, 0.6), pt(45.2, 2.2), pt(42.6, 3), 6).slice(1),
  ...cub(pt(42.6, 3), pt(32, 4.6), pt(16, 7.2), pt(2, 9.4), 10).slice(1),
  ...cub(pt(2, 9.4), pt(-6, 10.8), pt(-14, 11), pt(-22, 10), 8).slice(1),
];

/** The lower jaw: cream lip scales barred black, the cream chin, its far side in black-brown shade. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    const g = ctx.createLinearGradient(0, -3, 0, 10);
    g.addColorStop(0, P.chin);
    g.addColorStop(0.4, K.cream);
    g.addColorStop(0.85, P.chinDeep);
    g.addColorStop(1, '#8c7b5a');
    ctx.fillStyle = g;
    ctx.fillRect(-24, -9, 72, 21);
    glaze(ctx, -8, 8.4, 14, 2.4, 0, K.black, 0.55);
    // The black scales of the cheek reach down behind the mouth's corner.
    glaze(ctx, -13, 1, 9, 6, 0.3, K.black, 0.6);
    glaze(ctx, 26, 1.6, 12, 1.4, -0.05, PAPER_FILL, 0.4);
    const bars = createRng(7193);
    for (let x = -1; x < 42; x += 4 + bars() * 3.4) pen.hair([pt(x, -3), pt(x - 0.8, 0.2 + bars() * 2.4)], 0.35 + bars() * 0.6, P.bar, 0.3 + bars() * 0.16);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.4, d.ink, 1);
  dissolveBack(ctx);
}

export const KING_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pale pink inside each jaw with a row of small teeth (no fangs). */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(8.4, 3.4) : lipPoints(-8, -3);
  const pink = [...a, ...[...b].reverse()];
  const teeth = pose === 'roof' ? lipPoints(7.4, 3) : lipPoints(-6.8, -2.4);
  for (let i = 2; i < teeth.length - 3; i += 2) {
    const [p, q] = [teeth[i]!, teeth[i + 1]!];
    const tip = pt(p.x - 1.3, p.y + s * 2);
    pen.fill([p, tip, q], PAPER_FILL, 1);
    pen.hair([p, tip, q], 0.25, P.line, 0.5);
  }
  pen.fill(pink, P.mouth, 1);
  pen.clipped(pink, () => pen.fill(pink.map((p) => pt(p.x, p.y + s * 2.4)), P.mouthDeep, 0.55));
  pen.stroke(closed(pink), 0.7, P.line, 0.9, false);
}

export const KING_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };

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
