import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { FLY_PAINT } from '../../../src/art/chapters/rainforestSnakePaint';
import type { SpriteArt } from '../../../src/art/types';

/**
 * The paradise flying snake's head from the side, facing +x, for the close
 * shots: the game's top-down head (chapters/rainforestSnakeHead.ts) walked
 * round to the camera with its own paint box (FLY_PAINT): long, with a
 * squared-off snout, glossy black, its shields edged yellow-green and
 * yellow-green bars across the snout, before the eye and over the crown,
 * the small temporal scales each lit green-yellow in the middle (the
 * body's own net), a big golden eye with a round pupil (it hunts by
 * sight), pale yellow-green lip scales seamed in black, a pink mouth and
 * small teeth.
 *
 * Built like ../gulpcapy/anacondaSide.ts (the same hinge, the same art
 * length, the same skull rise and chin drop, so ../headSeam.ts joins it to
 * the neck the same way): FLY_UPPER (skull and upper jaw; eye 'open' |
 * 'squeeze' | 'happy'), FLY_LOWER (the lower jaw), FLY_INSIDE ('roof' |
 * 'floor'). Hinge to tip is FLY_JAW_ART art units.
 */
export const FLY_JAW_ART = 45.5;
export type FlyEye = 'open' | 'squeeze' | 'happy';

const F = FLY_PAINT;
const MOUTH = { throat: '#4a1c22', deep: '#b87278', floor: '#e6b5ae', front: '#f2d2c8' } as const;

const lipPoints = (y0: number, y1: number, n = 26): Pt[] => Array.from({ length: n + 1 }, (_, i) => pt(-2 + (i / n) * 46, y0 + (y1 - y0) * (i / n)));

/** The back of a jaw dissolves into the neck, where the body strip takes over. */
function fadeBack(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(-24, 0, -8, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-30, -24, 22, 48);
  ctx.restore();
}

const EYE = pt(29.6, -8.8);
const EYE_R = 4.3;

/** The eye: big and golden, a round black pupil, a wet catchlight, a black rim and a brow shield over it; or shut. */
function eye(d: Draw, state: FlyEye): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = EYE;
  const r = EYE_R;
  const ball = oval(c.x, c.y, r, r * 0.94, 28);
  pen.fill(oval(c.x, c.y, r * 1.28, r * 1.22, 28), F.net, 0.95);
  if (state !== 'open') {
    pen.fill(ball, F.blackLit, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 0.9), pt(c.x - 1.8, c.y - 3.2), pt(c.x + 1.8, c.y - 3.2), pt(c.x + r, c.y + 0.9), 10)
      : cub(pt(c.x - r, c.y - 0.6), pt(c.x - 1.8, c.y + 1.2), pt(c.x + 1.8, c.y + 1.2), pt(c.x + r, c.y - 0.6), 10);
    pen.stroke(line, 1.3, F.lime, 0.9, false);
    pen.stroke(line, 0.6, d.ink, 1, false);
    return;
  }
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.9, c.y - 1, 0.3, c.x, c.y, r * 1.05);
    g.addColorStop(0, '#f2d77a');
    g.addColorStop(0.45, F.iris);
    g.addColorStop(0.85, '#7a5a18');
    g.addColorStop(1, '#2a1e08');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    // Fine radial fibres in the iris, and the brow's shade over its top.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      pen.hair([pt(c.x + Math.cos(a) * r * 0.45, c.y + Math.sin(a) * r * 0.45), pt(c.x + Math.cos(a) * r * 0.92, c.y + Math.sin(a) * r * 0.9)], 0.18, '#6a4a12', 0.5);
    }
    pen.fill(oval(c.x + 0.2, c.y + 0.1, 1.85, 1.85, 18), '#070605', 1);
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.4)), F.black, 0.55);
  });
  pen.stroke(closed(ball), 0.8, d.ink, 1, false);
  pen.dot(c.x - 1.3, c.y - 1.4, 0.85, PAPER_FILL, 1);
  pen.dot(c.x + 1.2, c.y + 1.5, 0.35, PAPER_FILL, 0.6);
}

const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -10.2), pt(-8, -11.4), pt(6, -12.4), pt(18, -12.8), 12),
  ...cub(pt(18, -12.8), pt(27, -14.6), pt(35, -12.8), pt(40.5, -9.4), 12).slice(1),
  ...cub(pt(40.5, -9.4), pt(44.6, -7), pt(46.4, -3.8), pt(45.5, 0.6), 8).slice(1),
  ...cub(pt(45.5, 0.6), pt(36, 2), pt(14, 2.6), pt(-22, 4), 14).slice(1),
];

/** A yellow-green bar across the head's top, fading down its side. */
function bar(ctx: CanvasRenderingContext2D, x: number, w: number, tilt: number): void {
  glaze(ctx, x, -11.6, w, 3.2, tilt, F.lime, 0.85);
  glaze(ctx, x - 0.4, -12.2, w * 0.7, 1.6, tilt, F.yellow, 0.6);
}

/** The small scales of the temple and cheek, each lit green-yellow in its middle, the black showing as a net. */
function temple(d: Draw): void {
  const { pen } = d;
  const rng = createRng(16301 + d.f);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9; i++) {
      const x = -16 + i * 3.3 + (row % 2) * 1.6;
      const y = -9.2 + row * 2.6;
      if (x > 22) continue;
      const fade = Math.max(0, Math.min(1, (x + 18) / 10));
      pen.fill(oval(x + rng() * 0.3, y, 1.05, 0.8, 10), row === 0 ? F.yellow : F.lime, (0.62 - row * 0.12) * fade);
    }
  }
}

/** The upper jaw and skull; the lip runs along y ≈ 1. */
function drawUpper(d: Draw, state: FlyEye): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(SKULL, PAPER_FILL, 1);
  pen.clipped(SKULL, () => {
    const g = ctx.createLinearGradient(0, -15, 0, 3);
    g.addColorStop(0, F.blackLit);
    g.addColorStop(0.3, '#1c2621');
    g.addColorStop(0.7, F.black);
    g.addColorStop(1, '#0a0e0c');
    ctx.fillStyle = g;
    ctx.fillRect(-24, -20, 74, 26);
    // Bars: over the snout, before the eye, over the crown, and on the nape.
    bar(ctx, 41, 3.4, 0.5);
    bar(ctx, 34.5, 3, 0.2);
    bar(ctx, 19, 4.2, 0);
    bar(ctx, 6, 3.6, 0);
    temple(d);
    // The shields' seams: black lines across the crown.
    for (const x of [44, 37.5, 31, 24.5, 12, 0]) pen.hair([pt(x + 0.8, -15), pt(x - 0.6, -8.6)], 0.5, F.net, 0.85);
    pen.hair(cub(pt(-6, -9.8), pt(8, -10.4), pt(20, -10.6), pt(26, -10.2), 10), 0.45, F.net, 0.7);
    // The lip scales, pale yellow-green, seamed in black.
    const lower = lipPoints(2.8, 0.6);
    const upper = lipPoints(-1.4, -1.8);
    pen.fill([...upper, ...[...lower].reverse()], F.lip, 0.95);
    pen.clipped([...upper, ...[...lower].reverse()], () => glaze(ctx, 20, 2, 26, 1.6, 0, F.lime, 0.5));
    for (let i = 3; i < 25; i += 4) pen.hair([upper[i]!, lower[i]!], 0.3, F.net, 0.4);
    pen.hair(upper, 0.5, F.net, 0.8);
    // The gloss: smooth shields, a sharp light along the crown.
    glaze(ctx, 22, -12.6, 13, 1, 0.04, PAPER_FILL, 0.55);
    glaze(ctx, 38, -10.8, 4, 0.8, 0.5, PAPER_FILL, 0.45);
  });
  // The nostril, on the side of the snout.
  pen.fill(oval(42.6, -5.6, 1.1, 0.8, 12), F.net, 1);
  pen.hair([pt(41.6, -6.4), pt(43.6, -6.3)], 0.3, F.lime, 0.7);
  eye(d, state);
  pen.stroke(SKULL.slice(0, 33), 1.6, d.ink, 1);
  pen.stroke(SKULL.slice(32), 1.2, d.ink, 1);
  fadeBack(ctx);
}

export const FLY_UPPER: SpriteArt<FlyEye> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -4), pt(10, -2.6), pt(32, -2), pt(44, -0.6), 12),
  ...cub(pt(44, -0.6), pt(45.6, 0.6), pt(45.4, 2.2), pt(43, 3.4), 6).slice(1),
  ...cub(pt(43, 3.4), pt(32, 6.6), pt(12, 8.6), pt(-22, 9.5), 12).slice(1),
];

/** The lower jaw: pale yellow-green lip scales seamed black, a pale throat greening back into the neck; the lip runs along y ≈ −1. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    const g = ctx.createLinearGradient(0, -3, 0, 9);
    g.addColorStop(0, F.lip);
    g.addColorStop(0.3, F.belly);
    g.addColorStop(0.7, F.green);
    g.addColorStop(1, F.greenDeep);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -6, 72, 18);
    const back = ctx.createLinearGradient(-22, 0, 40, 0);
    back.addColorStop(0, 'rgba(18,24,21,0.75)');
    back.addColorStop(0.5, 'rgba(18,24,21,0.2)');
    back.addColorStop(1, 'rgba(18,24,21,0)');
    ctx.fillStyle = back;
    ctx.fillRect(-24, -6, 72, 18);
    for (let i = 0; i < 7; i++) pen.hair([pt(i * 6.5 - 2, -3), pt(i * 6.5 - 3, 0.4)], 0.3, F.net, 0.4);
    pen.hair(cub(pt(-20, 1.6), pt(4, 1.4), pt(26, 0.8), pt(42, 0.2), 10), 0.4, F.net, 0.55);
    pen.fill(CHIN.map((p) => pt(p.x, p.y + 5.6)), F.greenDeep, 0.3);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.4, d.ink, 1);
  fadeBack(ctx);
}

export const FLY_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The pink inside each jaw, with its small teeth, fading in as the mouth opens: on the same hinge as the jaw. */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(6.8, 3) : lipPoints(-6.4, -2.6);
  const pink = [...a, ...[...b].reverse()];
  const teeth = pose === 'roof' ? lipPoints(6.2, 2.8) : lipPoints(-5.8, -2.4);
  for (let i = 2; i < teeth.length - 2; i += 2) {
    const [p, q] = [teeth[i]!, teeth[i + 1]!];
    const tip = pt(p.x - 1.6, p.y + s * 2.4);
    pen.fill([p, tip, q], PAPER_FILL, 1);
    pen.hair([p, tip, q], 0.3, d.ink, 0.55);
  }
  pen.fill(pink, MOUTH.floor, 1);
  pen.clipped(pink, () => {
    pen.fill(pink.map((p) => pt(p.x, p.y + s * 2.4)), MOUTH.deep, 0.6);
    glaze(pen.ctx, -10, s * 4, 14, 5, 0, MOUTH.throat, 0.5);
  });
  pen.stroke(closed(pink), 0.7, d.ink, 0.9, false);
}

export const FLY_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };
