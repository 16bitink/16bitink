import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { SIDE_PAINT } from '../../../src/art/chapters/dunesSnakePaint';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';

/**
 * The sidewinder's head from the side, facing +x, its mouth shut: the game's
 * top-down head (chapters/dunesSnakeHeadArt.ts) walked round to the camera
 * with its paint box (SIDE_PAINT), laid out as the cobra short's python head
 * (gulppython/pythonArt.ts). A pit viper's head: deep and broad at the jaw's
 * angle, far wider than the slim neck, a short blunt snout. Over the eye the
 * supraocular scale stands up as a pointed horn (the "horned rattlesnake"),
 * lit on its front facet. Under it a pale buff eye with an upright slit pupil
 * and a catchlight, the brown stripe from the eye back to the jaw's angle,
 * the heat pit between the nostril and the eye, cream lips, the sand-pale
 * skin peppered with grains and ticked with keeled scales. The origin is
 * where the head meets the neck (profile.ts HEAD_A), the snout at x = 36.
 * Eyes: 'wide' (looking ahead) and 'glare' (the brow lowered over it).
 */
export type SwEye = 'wide' | 'glare';

const S = SIDE_PAINT;
const LINE = '#21170e';
const P = {
  top: '#e8d4ae', cheek: '#d6ba90', low: '#c4a275', lip: '#f4ead2', lipDeep: '#c9b08a',
  stripe: '#7a5536', stripeDeep: '#4e3420', pit: '#2e2014', horn: S.horn, hornLit: '#fbf3df', hornDeep: '#b49a72',
  iris: '#d8c49a', irisLit: '#f2e6c4', irisDeep: '#8a7048', pupil: '#0c0806',
} as const;

export const SW_SNOUT_X = 36;
const SNOUT: Pt = pt(SW_SNOUT_X, 0.4);
const RICTUS: Pt = pt(3, 6.4);

const TOP: readonly Pt[] = [
  ...cub(pt(-8, -7.6), pt(-4, -10.6), pt(2, -12), pt(10, -12.1), 10),
  ...cub(pt(10, -12.1), pt(17, -12.2), pt(23, -11.4), pt(29, -8.8), 10).slice(1),
  ...cub(pt(29, -8.8), pt(33.6, -6.6), pt(36.4, -3), SNOUT, 8).slice(1),
];
const LIP: readonly Pt[] = cub(SNOUT, pt(27, 2), pt(13, 3.8), RICTUS, 14);
const CHIN: readonly Pt[] = [
  ...cub(SNOUT, pt(35.8, 3), pt(32, 5.4), pt(25, 7), 8),
  ...cub(pt(25, 7), pt(17, 9), pt(8, 13), pt(1.5, 14.2), 10).slice(1),
  ...cub(pt(1.5, 14.2), pt(-3.5, 14.6), pt(-6, 10.6), pt(-8, 7.6), 8).slice(1),
];

const outline = (): Pt[] => [...TOP, ...CHIN.slice(1)];

const EYE: Pt = pt(20.6, -5);
const EYE_R = 3.4;
const HORN: readonly Pt[] = [
  ...cub(pt(25.4, -9.8), pt(23.4, -12.2), pt(20.8, -15.4), pt(17.2, -18.8), 8),
  ...cub(pt(17.2, -18.8), pt(17.8, -15.2), pt(16.6, -13), pt(14.6, -12), 6).slice(1),
];

function eye(d: Draw, state: SwEye): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = EYE;
  const r = EYE_R;
  const ball = oval(c.x, c.y, r, r * 0.95, 24);
  pen.fill(oval(c.x, c.y, r + 0.9, r * 0.95 + 0.8, 24), P.stripeDeep, 0.5);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.6, c.y + 0.5, 0.2, c.x, c.y, r * 1.05);
    g.addColorStop(0, P.irisLit);
    g.addColorStop(0.55, P.iris);
    g.addColorStop(1, P.irisDeep);
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    const rng = createRng(4401);
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const q = rng() * r * 0.9;
      pen.dot(c.x + Math.cos(a) * q, c.y + Math.sin(a) * q, 0.18, P.stripeDeep, 0.4);
    }
    pen.fill(oval(c.x + 0.15, c.y, 0.5, r * 0.88, 16), P.pupil, 1);
    // The brow's shade over the top of the eye: deeper when it glares.
    const lid = state === 'glare' ? 0.55 : 1.45;
    pen.fill(ball.map((p) => pt(p.x, p.y - r * lid)), P.stripeDeep, state === 'glare' ? 0.85 : 0.4);
  });
  pen.stroke(closed(ball), 0.55, LINE, 1, false);
  pen.dot(c.x - 1, c.y + (state === 'glare' ? 0.2 : -0.9), 0.6, PAPER_FILL, 1);
  pen.dot(c.x + 1.1, c.y + 1.2, 0.22, PAPER_FILL, 0.6);
}

/** The horn over the eye: a pointed scale standing up off the brow, its front facet lit, a ridge up it. */
function horn(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(HORN, PAPER_FILL, 1);
  pen.clipped([...HORN], () => {
    const g = ctx.createLinearGradient(30, -9, 22, -16);
    g.addColorStop(0, P.horn);
    g.addColorStop(0.5, P.hornLit);
    g.addColorStop(1, P.hornDeep);
    ctx.fillStyle = g;
    ctx.fillRect(18, -20, 16, 14);
    glaze(ctx, 23.2, -11.6, 2, 3.4, 0.5, P.hornDeep, 0.45);
  });
  pen.hair(cub(pt(22.2, -10.6), pt(20.6, -13), pt(19, -15.4), pt(17.6, -18.2), 6), 0.4, P.hornDeep, 0.8);
  pen.stroke(HORN, 0.9, d.ink, 1, false);
}

function markings(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  // The brown stripe from the eye back to the jaw's angle, softly edged.
  const stripe = [
    ...cub(pt(17, -4.4), pt(12, -4), pt(6, -1.6), pt(0, 1.4), 10),
    ...cub(pt(0.4, 3.4), pt(6, 0.6), pt(12, -2), pt(17.2, -2.6), 10),
  ];
  pen.fill(stripe, P.stripe, 0.34);
  pen.clipped(stripe, () => glaze(ctx, 10, 1.4, 8, 1.2, -0.35, P.stripeDeep, 0.3));
  // The nape's paired dark marks, fading back into the neck.
  for (const [x, y, rx, ry] of [[-3, -8, 3.4, 1.8], [-5, 4.4, 3, 1.6], [5, -10.2, 2.6, 1.3], [11, 6.8, 2.4, 1.3], [26, -8.4, 1.8, 1], [9, -6.4, 1.6, 0.9]] as const) {
    pen.fill(oval(x, y, rx, ry, 18), S.blotch, 0.55);
    pen.hair(closed(oval(x, y, rx, ry, 18)), 0.25, S.blotchDeep, 0.5);
  }
}

function grains(d: Draw): void {
  const rng = createRng(6271);
  for (let i = 0; i < 170; i++) {
    const x = -6 + rng() * 40;
    const y = -11 + rng() * 22;
    if (rng() < 0.5) d.pen.hair([pt(x, y), pt(x + 0.8, y + 0.4), pt(x + 0.6, y + 1.1)], 0.15, LINE, 0.18);
    else d.pen.dot(x, y, 0.16 + rng() * 0.18, S.fleck, 0.35);
  }
  // The heat pit and the nostril.
  d.pen.fill(oval(30.4, -2.4, 1.1, 0.8, 12), P.pit, 0.95);
  d.pen.dot(34, -3.8, 0.65, LINE, 0.95);
}

function drawHead(d: Draw, state: SwEye): void {
  const { pen } = d;
  const { ctx } = pen;
  const shape = outline();
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, -12, 0, 13);
    g.addColorStop(0, P.top);
    g.addColorStop(0.35, P.cheek);
    g.addColorStop(0.55, P.low);
    g.addColorStop(0.72, P.lip);
    g.addColorStop(1, P.lipDeep);
    ctx.fillStyle = g;
    ctx.fillRect(-12, -14, 52, 30);
    glaze(ctx, 12, -10, 16, 2.2, 0.03, PAPER_FILL, 0.35);
    glaze(ctx, 8, -2, 9, 4, 0, S.pink, 0.3);
    markings(d);
    pen.fill([...LIP, ...CHIN.slice(0, 14).reverse()], P.lip, 0.88);
    // The jowls' round at the jaw's angle, shaded under.
    glaze(ctx, 4, 12, 10, 2.6, 0, '#8a7050', 0.4);
    glaze(ctx, 6, 7, 6, 3, 0, PAPER_FILL, 0.18);
    grains(d);
    // The brow overhangs the eye: a shade under its ledge.
    glaze(ctx, 20.4, -8.8, 5, 1.2, 0.1, P.stripeDeep, 0.35);
  });
  eye(d, state);
  // The mouth is shut: one firm line along the lips.
  pen.hair(LIP, 0.8, LINE, 1);
  pen.stroke(TOP, 1.1, d.ink, 1);
  pen.stroke(CHIN, 1, d.ink, 1);
  horn(d);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const fade = ctx.createLinearGradient(-10, 0, -3, 0);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(-30, -30, 33, 60);
  ctx.restore();
}

export const SW_HEAD: SpriteArt<SwEye> = { frame: 130, res: 10, poses: ['wide', 'glare'], draw: drawHead };
