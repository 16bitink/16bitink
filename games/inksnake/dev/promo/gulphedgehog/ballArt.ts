import { closed, type Draw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { mix } from '../../../src/art/wash';
import { ellipseAt, glaze } from '../../../src/art/critters/preyKit';
import { softShadow } from '../../../src/art/chapters/barrensCrittersBeast';
import { scatter } from '../../../src/art/chapters/barrensCrittersKit';
import { HOG } from '../../../src/art/chapters/heathHedgehogHead';
import { createRng } from '../../../src/logic/rng';

/**
 * The hedgehog rolled into a ball, from above: the game's own pen, palette
 * and spine strokes (art/chapters/heathHedgehog.ts) laid round a round
 * mantle instead of an egg: every spine bristles outward from the crown, so
 * the ball is a spiky burr with no face and no feet. About 36 across, its
 * centre at the origin (the walking hedgehog's mantle centre).
 */
export const BALL_R = 16.5;

const mantle = (): Pt[] => Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2;
  return pt(Math.cos(a) * BALL_R, Math.sin(a) * BALL_R * 0.97);
});

function spines(d: Draw, shape: readonly Pt[], seed: number): void {
  const { pen } = d;
  const rng = createRng(seed);
  const roots = scatter(rng, shape, 640, 0.95).sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
  for (const r of roots) {
    const out = Math.atan2(r.y, r.x);
    const a = out + (rng() - 0.5) * 0.5;
    const rim = Math.min(1, Math.hypot(r.x, r.y) / BALL_R);
    const len = (3.4 + 4.2 * rim) * (0.85 + rng() * 0.4);
    const u = pt(Math.cos(a), Math.sin(a));
    const at = (t: number): Pt => pt(r.x + u.x * len * t + -u.y * 0.15 * t * t, r.y + u.y * len * t + u.x * 0.15 * t * t);
    const w = 0.66 + 0.18 * rng();
    pen.hair([at(0), at(0.5), at(1)], w, rng() < 0.15 ? mix(HOG.spine, HOG.light, 0.5) : HOG.spine, 0.95);
    pen.hair([at(0.48), at(0.66), at(0.84)], w * 1.05, rng() < 0.3 ? HOG.root : HOG.band, 0.9);
    pen.hair([at(0), at(0.12), at(0.24)], w * 0.9, HOG.root, 0.6 + rim * 0.2);
    if (rng() < 0.35) pen.hair([at(0.1), at(0.9)], 0.18, HOG.deep, 0.45);
  }
}

function draw(d: Draw): void {
  const { pen } = d;
  const shape = mantle();
  softShadow(d, [shape.map((p) => pt(p.x * 1.1, p.y * 1.1))], pt(2.2, 3.2), 0.2, 1.6);
  pen.fill(shape, HOG.mass, 1);
  pen.clipped(shape, () => glaze(d, -3, 3, 15, 13, 0, HOG.deep, 0.6));
  spines(d, shape, 9140);
  pen.clipped(shape, () => {
    glaze(d, -5, -5, 11, 7, -0.3, HOG.light, 0.28);
    pen.crescent(shape, pt(-3, -4.5), () => pen.fill(shape, HOG.deep, 0.3));
    pen.crescent(shape, pt(-1.2, -1.8), () => pen.fill(shape, HOG.deep, 0.2));
  });
  pen.stroke(closed(shape), 0.45, d.ink, 0.35);
  // The crown, where the spines part, dark at the middle of the burr.
  pen.fill(ellipseAt(0, 0, 2.4, 2.2, 0, 14), HOG.root, 0.8);
}

export const BALL_ART: SpriteArt<'ball'> = { frame: 80, res: 2, poses: ['ball'], draw };
