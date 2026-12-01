import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { eggOutline } from './story';

/**
 * The helmeted guineafowl's egg from the side, lying on the ground with its
 * pointed end at +x, in the game's colours (chapters/savannaCrittersEggs.ts:
 * cream-buff, finely freckled brown) but painted for the close shot: a warm
 * wash rounded by light from the upper left, a bounce of ground light along
 * its underside, fine speckles and pores thinning where the light falls, a
 * glossy window and a crisp highlight. And the same shell, cracked inside
 * the snake and folded flat, as the egg-eater spits it out: clean, no mess.
 *
 * Art units are a tenth of world units (ART_K).
 */
export const ART_K = 10;

const SHELL = {
  base: '#ead5a5',
  warm: '#d6b277',
  deep: '#8f6c40',
  bounce: '#e0b27a',
  speck: '#8a5e34',
  speckDark: '#5e3e22',
  membrane: '#fbf4e2',
} as const;

const OUTLINE: readonly Pt[] = Array.from({ length: 72 }, (_, i) => {
  const p = eggOutline((i / 72) * Math.PI * 2);
  return pt(p.x / ART_K, p.y / ART_K);
});
const RX = 26.2 * 1.1;
const RY = 19.6;

/** Fine freckles and pores, fewer under the light (the upper left). */
function speckles(d: Draw, shape: readonly Pt[], seed: number, rx: number, ry: number, n: number): void {
  const { pen } = d;
  const { ctx } = pen;
  const rng = createRng(seed);
  pen.clipped(shape, () => {
    for (let i = 0; i < n; i++) {
      const x = (rng() * 2 - 1) * rx;
      const y = (rng() * 2 - 1) * ry;
      const lit = Math.max(0, 0.5 - (x / rx) * 0.3 - (y / ry) * 0.6);
      if (rng() < lit) continue;
      const r = 0.1 + rng() ** 2 * 0.42;
      ctx.globalAlpha = 0.35 + rng() * 0.5;
      ctx.fillStyle = rng() < 0.25 ? SHELL.speckDark : SHELL.speck;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.6 + rng() * 0.4), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function paintEgg(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const shape = OUTLINE;
  pen.fill(shape, SHELL.base, 1);
  pen.clipped(shape, () => {
    // The round: lit upper left, warm through the middle, deep at the lower right.
    const g = ctx.createRadialGradient(-RX * 0.32, -RY * 0.42, RX * 0.05, -RX * 0.08, -RY * 0.1, RX * 1.12);
    g.addColorStop(0, 'rgba(255,250,234,0.85)');
    g.addColorStop(0.3, 'rgba(255,248,228,0.15)');
    g.addColorStop(0.62, 'rgba(214,178,119,0.35)');
    g.addColorStop(0.86, 'rgba(160,118,70,0.6)');
    g.addColorStop(1, 'rgba(120,86,50,0.8)');
    ctx.fillStyle = g;
    ctx.fillRect(-RX * 1.4, -RY * 1.6, RX * 2.8, RY * 3.2);
    // Ground light bounced up into its underside.
    glaze(ctx, 0, RY * 0.95, RX * 0.8, RY * 0.22, 0, SHELL.bounce, 0.4);
    // Soft blooms of colour in the wash.
    const rng = createRng(4471);
    for (let i = 0; i < 7; i++) glaze(ctx, (rng() * 1.6 - 0.8) * RX, (rng() * 1.4 - 0.7) * RY, RX * 0.2, RY * 0.16, rng() * 3, i % 2 ? SHELL.warm : SHELL.speck, 0.1);
  });
  speckles(d, shape, 4481, RX, RY, 520);
  // The glossy window and its crisp highlight.
  pen.fill(Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return pt(-RX * 0.34 + Math.cos(a) * RX * 0.24 * Math.cos(-0.5) - Math.sin(a) * RY * 0.13 * Math.sin(-0.5), -RY * 0.5 + Math.cos(a) * RX * 0.24 * Math.sin(-0.5) + Math.sin(a) * RY * 0.13 * Math.cos(-0.5));
  }), PAPER_FILL, 0.5);
  pen.hair(cub(pt(-RX * 0.62, -RY * 0.32), pt(-RX * 0.56, -RY * 0.66), pt(-RX * 0.34, -RY * 0.8), pt(-RX * 0.12, -RY * 0.84), 12), 0.7, PAPER_FILL, 0.85);
  pen.dot(-RX * 0.42, -RY * 0.52, 0.85, PAPER_FILL, 0.95);
  // Thin interior ink along the shaded lower rim, then the firm outline.
  pen.hair(OUTLINE.slice(8, 30).map((p) => pt(p.x * 0.95, p.y * 0.93)), 0.22, d.ink, 0.35);
  pen.stroke(closed(shape), 0.34, d.ink, 0.95);
}

export const EGG_ART: SpriteArt<'egg'> = { frame: 64, res: 3, poses: ['egg'], draw: paintEgg };

/** The folded shell: a long flat boat of crushed shell, its broken edges rolled in along the top, the white membrane showing at the fold. */
const FOLD_LEN = 15;
const FOLD_H = 4.6;
const FOLDED: readonly Pt[] = [
  ...cub(pt(-FOLD_LEN, 0.6), pt(-FOLD_LEN * 0.7, -FOLD_H * 1.05), pt(-2, -FOLD_H * 1.2), pt(4, -FOLD_H * 0.95), 12),
  ...cub(pt(4, -FOLD_H * 0.95), pt(9, -FOLD_H * 0.8), pt(FOLD_LEN * 0.9, -FOLD_H * 0.5), pt(FOLD_LEN, 0.2), 10).slice(1),
  ...cub(pt(FOLD_LEN, 0.2), pt(FOLD_LEN * 0.8, FOLD_H * 0.9), pt(-FOLD_LEN * 0.6, FOLD_H * 1.05), pt(-FOLD_LEN, 0.6), 14).slice(1),
];
const SEAM = cub(pt(-FOLD_LEN * 0.86, -0.2), pt(-6, -FOLD_H * 0.62), pt(5, -FOLD_H * 0.5), pt(FOLD_LEN * 0.86, -0.4), 16);

function paintFolded(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  pen.fill(FOLDED, SHELL.base, 1);
  pen.clipped(FOLDED, () => {
    const g = ctx.createLinearGradient(0, -FOLD_H, 0, FOLD_H);
    g.addColorStop(0, 'rgba(255,250,234,0.6)');
    g.addColorStop(0.45, 'rgba(214,178,119,0.2)');
    g.addColorStop(1, 'rgba(130,94,56,0.65)');
    ctx.fillStyle = g;
    ctx.fillRect(-FOLD_LEN - 1, -FOLD_H - 2, FOLD_LEN * 2 + 2, FOLD_H * 2 + 4);
    glaze(ctx, 2, FOLD_H * 0.8, FOLD_LEN * 0.7, 0.9, 0, SHELL.bounce, 0.35);
  });
  speckles(d, FOLDED, 4491, FOLD_LEN, FOLD_H, 150);
  // The rolled-in edges along the top: the white membrane, and the crumple creases across.
  pen.stroke(SEAM, 1.3, SHELL.membrane, 0.95);
  pen.hair(SEAM.map((p) => pt(p.x, p.y + 0.75)), 0.3, d.ink, 0.6);
  for (const [x, lean] of [[-8, 1.4], [-2, -1], [6, 1.2], [11, -0.8]] as const) {
    pen.hair(cub(pt(x, -FOLD_H * 0.55), pt(x + lean * 0.4, -1), pt(x + lean, 1.4), pt(x + lean * 0.6, FOLD_H * 0.7), 8), 0.26, d.ink, 0.55);
    pen.hair([pt(x - 0.6, -FOLD_H * 0.5), pt(x - 0.6 + lean, FOLD_H * 0.55)], 0.3, PAPER_FILL, 0.5);
  }
  pen.dot(-FOLD_LEN * 0.45, -FOLD_H * 0.55, 0.45, PAPER_FILL, 0.9);
  pen.stroke(closed(FOLDED.slice(0, -1)), 0.34, d.ink, 0.95);
}

export const SHELL_ART: SpriteArt<'folded'> = { frame: 40, res: 3, poses: ['folded'], draw: paintFolded };
