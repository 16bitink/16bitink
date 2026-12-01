import { closed, cub, type Draw, oval, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { blotchShape, glaze } from '../../../src/art/snakes/cornPaint';
import { EGG_PAINT, paintEggMark } from '../../../src/art/chapters/savannaSnakePaint';
import type { SpriteArt } from '../../../src/art/types';

/**
 * The egg-eater's head from the side, facing +x, for the close shots: the
 * game's top-down head (chapters/savannaSnakeHead.ts) walked round to the
 * camera with the same paint box (EGG_PAINT): small and rounded, a short
 * blunt snout, the eye big for a night hunter with an upright pupil and a
 * grey-brown iris, the crown dust-lit and sinking to cool grey on the cheek,
 * the dark arm of the night adder's V running back from the eye to the
 * nape, pale lip scales, keeled scales finely hatched. No teeth to speak of
 * and a dark mouth lining, as the real snake.
 *
 * Sprites hinged at their origins, as ../gulpcapy/anacondaSide.ts (whose
 * proportions they keep, so ../headSeam.ts and neck.ts join them the same):
 * EGG_UPPER (skull and upper jaw; eye 'open' | 'squeeze' | 'happy'),
 * EGG_LOWER, EGG_INSIDE ('roof' | 'floor'). Hinge to tip is EGG_JAW_ART.
 */
export const EGG_JAW_ART = 45.5;
export type SideEye = 'open' | 'squeeze' | 'happy';

const E = EGG_PAINT;
const WASH = [E.dust, E.ground, E.cool, '#8a8070', E.lip] as const;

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

/** The eye under a scaly brow: a grey-brown iris, an upright pupil, a wet catchlight; or shut. */
function eye(d: Draw, c: Pt, state: SideEye): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = 3.7;
  const ball = oval(c.x, c.y, r, r * 0.92, 24);
  if (state !== 'open') {
    pen.fill(ball, E.cool, 1);
    const line = state === 'happy'
      ? cub(pt(c.x - r, c.y + 0.8), pt(c.x - 1.6, c.y - 2.8), pt(c.x + 1.6, c.y - 2.8), pt(c.x + r, c.y + 0.8), 10)
      : cub(pt(c.x - r, c.y - 0.6), pt(c.x - 1.6, c.y + 1), pt(c.x + 1.6, c.y + 1), pt(c.x + r, c.y - 0.6), 10);
    pen.stroke(line, 1.3, d.ink, 1, false);
    return;
  }
  pen.fill(ball.map((p) => pt(p.x + 0.4, p.y + 0.6)), d.ink, 0.35);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.9, c.y - 0.9, 0.2, c.x, c.y, r * 1.05);
    g.addColorStop(0, '#c9b48e');
    g.addColorStop(0.5, E.iris);
    g.addColorStop(1, '#2c241a');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    // Fine dark flecks in the iris, the pupil a tall slit.
    for (const [dx, dy] of [[-1.8, 1.2], [1.9, -0.9], [1.4, 1.8], [-1.2, -1.9]] as const) pen.dot(c.x + dx, c.y + dy, 0.35, E.markDeep, 0.45);
    pen.fill(oval(c.x + 0.2, c.y + 0.1, 0.75, 2.9, 14), '#0c0906', 1);
    // The brow's shade over the top of the eye: its lid.
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.25)), E.shadow, 0.55);
  });
  pen.stroke(closed(ball), 0.8, d.ink, 1, false);
  pen.hair(cub(pt(c.x - r * 1.1, c.y - r * 0.55), pt(c.x - 1.4, c.y - r * 1.25), pt(c.x + 1.6, c.y - r * 1.25), pt(c.x + r * 1.1, c.y - r * 0.5), 10), 0.7, d.ink, 0.8);
  pen.dot(c.x - 1.1, c.y - 1.2, 0.65, PAPER_FILL, 1);
}

/** The skull's outline: low behind, a rounded crown over the eye, a short blunt snout; the lip along y ≈ 1. */
const SKULL: readonly Pt[] = [
  ...cub(pt(-22, -10.5), pt(-8, -11.8), pt(6, -13.4), pt(18, -13.8), 12),
  ...cub(pt(18, -13.8), pt(28, -14.4), pt(36, -12.4), pt(41, -8.6), 12).slice(1),
  ...cub(pt(41, -8.6), pt(45, -5.6), pt(46.6, -2.4), pt(45.5, 0.8), 8).slice(1),
  ...cub(pt(45.5, 0.8), pt(36, 2), pt(14, 2.6), pt(-22, 4), 14).slice(1),
];
const EYE = pt(30.5, -8.4);

/** The upper jaw and skull. */
function drawUpper(d: Draw, state: SideEye): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(SKULL, PAPER_FILL, 1);
  pen.clipped(SKULL, () => {
    const g = ctx.createLinearGradient(0, -15, 0, 3);
    [0, 0.25, 0.55, 0.8, 1].forEach((s, i) => g.addColorStop(s, WASH[i]!));
    ctx.fillStyle = g;
    ctx.fillRect(-24, -20, 74, 26);
    glaze(ctx, 16, -12.4, 20, 2.2, 0.03, E.warm, 0.4);
    glaze(ctx, 6, -2, 26, 3, 0, E.shadow, 0.18);
    // The V's dark arm from behind the eye back down the nape, finely edged paler as the body's chevrons, and the chevron on the nape.
    const arm = cub(pt(27, -12.6), pt(18, -11.4), pt(4, -9.4), pt(-14, -7.2), 16);
    const band = ribbon(arm, (u) => 1.5 + 0.9 * u).shape;
    paintEggMark(ctx, band, 9301 + d.f, d.ink, 0.3, 0.5);
    paintEggMark(ctx, blotchShape(-16, -10.6, 6.5, 3.2, 9311, { rough: 0.14, pow: 2.2, lobe: 0.1, n: 30 }), 9312 + d.f, d.ink, 0.5, 0.4);
    // A dark streak from the eye to the corner of the mouth.
    pen.fill(ribbon(cub(pt(27.5, -6), pt(22, -3.6), pt(14, -1.6), pt(4, -0.6), 12), (u) => 1.5 - 0.8 * u).shape, E.markLit, 0.55);
    for (const [x, y, rx] of [[10, -5.6, 1.2], [36, -10.2, 0.9], [2, -4, 1], [20, -6.4, 0.8]] as const) {
      glaze(ctx, x, y, rx, rx * 0.8, 0, E.mark, 0.5);
    }
    // The lip scales, pale, each edged in grey.
    const lower = lipPoints(2.8, 0.8);
    const upper = lipPoints(-1.6, -2.4);
    pen.fill([...upper, ...[...lower].reverse()], E.lip, 0.95);
    for (let i = 2; i < 25; i += 3) pen.hair([upper[i]!, lower[i]!], 0.45, E.cool, 0.7);
    pen.hair(upper, 0.45, E.cool, 0.7);
    // Dust on the crown and the keels of its small scales.
    glaze(ctx, 22, -13, 12, 1.1, 0.05, PAPER_FILL, 0.16);
    for (let x = -14; x < 40; x += 2.8) pen.hair([pt(x, -8.6 + Math.sin(x) * 0.4), pt(x + 1.5, -7.8)], 0.25, E.shadow, 0.4);
    for (let x = -12; x < 38; x += 3.4) pen.hair([pt(x, -4.2 + Math.cos(x) * 0.3), pt(x + 1.5, -3.6)], 0.22, E.shadow, 0.3);
  });
  // The nostril, near the snout's tip.
  pen.fill(oval(42.6, -5.2, 1, 0.7, 12), E.markDeep, 0.9);
  eye(d, EYE, state);
  pen.stroke(SKULL.slice(0, 33), 1.5, d.ink, 1);
  pen.stroke(SKULL.slice(32), 1.1, d.ink, 1);
  fadeBack(ctx);
}

export const EGG_UPPER: SpriteArt<SideEye> = { frame: 104, res: 7, poses: ['open', 'squeeze', 'happy'], draw: drawUpper };

const CHIN: readonly Pt[] = [
  ...cub(pt(-22, -4), pt(10, -2.6), pt(32, -2), pt(43.5, -0.6), 12),
  ...cub(pt(43.5, -0.6), pt(45.2, 0.6), pt(45, 2.2), pt(42.6, 3.2), 6).slice(1),
  ...cub(pt(42.6, 3.2), pt(32, 6.4), pt(12, 8.6), pt(-22, 9.5), 12).slice(1),
];

/** The lower jaw: pale lip scales, a creamy throat shaded underneath; the lip along y ≈ −1. */
function drawLower(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(CHIN, PAPER_FILL, 1);
  pen.clipped(CHIN, () => {
    pen.fill(CHIN, E.belly, 0.97);
    ctx.save();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = E.lip;
    ctx.beginPath();
    CHIN.slice(0, 12).forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
    for (const x of [-4, 8, 20, 31]) glaze(ctx, x, -1.2, 1.1, 0.9, 0, E.cool, 0.6);
    glaze(ctx, 8, 7, 22, 3, 0.05, E.cool, 0.35);
    pen.fill(CHIN.map((p) => pt(p.x, p.y + 5.6)), E.shadow, 0.22);
    for (let i = 0; i < 9; i++) pen.hair([pt(i * 5 - 2, -3), pt(i * 5 - 3, 0.6)], 0.4, E.cool, 0.55);
  });
  pen.stroke(closed(CHIN.slice(0, -1)), 1.3, d.ink, 1);
  fadeBack(ctx);
}

export const EGG_LOWER: SpriteArt<'jaw'> = { frame: 104, res: 7, poses: ['jaw'], draw: drawLower };

/** The inside of each jaw: the egg-eater's dark lining and pale gums, no fangs; it fades in as the mouth opens, on the jaw's hinge. */
function drawInside(d: Draw, pose: 'roof' | 'floor'): void {
  const { pen } = d;
  const s = pose === 'roof' ? 1 : -1;
  const a = pose === 'roof' ? lipPoints(4.2, 1.6) : lipPoints(-3.2, -0.6);
  const b = pose === 'roof' ? lipPoints(6.8, 3) : lipPoints(-6.4, -2.6);
  const lining = [...a, ...[...b].reverse()];
  pen.fill(lining, E.gum, 1);
  pen.clipped(lining, () => {
    pen.fill(lining.map((p) => pt(p.x, p.y + s * 2.4)), E.mouth, 0.7);
    glaze(pen.ctx, -10, s * 4, 14, 5, 0, E.mouthDeep, 0.6);
    glaze(pen.ctx, 36, s * 2.4, 8, 1.2, 0, '#9c8a8c', 0.4);
  });
  pen.stroke(closed(lining), 0.6, d.ink, 0.8, false);
}

export const EGG_INSIDE: SpriteArt<'roof' | 'floor'> = { frame: 104, res: 7, poses: ['roof', 'floor'], draw: drawInside };
