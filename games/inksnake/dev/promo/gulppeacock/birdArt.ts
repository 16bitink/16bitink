import { closed, cub, type Draw, makeDraw, oval, pt, ribbon } from '../../../src/art/kit';
import { INK, PAPER_FILL } from '../../../src/art/palette';
import { makeCanvas, type Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { createRng } from '../../../src/logic/rng';
import { bodyBottom, bodyTop } from './story';

/**
 * The Indian peacock from the side, facing +x, 4 world px to an art unit: a
 * cobalt breast running to a black-green belly, the gold-green scales of the
 * back, the wing barred black and buff over rusty quills; the neck as a strip
 * to bend; the head with its fan crest, black eye line and bare white
 * patches; long grey legs.
 */
export const PX = 4;
/** The place along the bird at the body sprite's middle. */
export const BODY_A = 165;
const C = {
  cobalt: '#1c49b8', lit: '#2f8ae0', cyan: '#5fd2ea', navy: '#12246e', violet: '#4336a8', green: '#0f5a4e', black: '#12241f',
  buff: '#e2cfa0', bar: '#3a2a1e', rust: '#b8672e', rustDeep: '#7a3c1a', bill: '#b9b3a0', billDeep: '#7c7462', leg: '#a08f78', legDeep: '#5e5040',
} as const;
const x = (a: number): number => (BODY_A - a) / PX;

function bodyShape(): Pt[] {
  const n = 60;
  const at = (i: number): number => 1 + (343 * i) / n;
  return [...Array.from({ length: n + 1 }, (_, i) => pt(x(at(i)), -bodyTop(at(i)) / PX)), ...Array.from({ length: n + 1 }, (_, i) => pt(x(at(n - i)), bodyBottom(at(n - i)) / PX))];
}

/** Rows of small scale-feathers over a shape, their round ends towards `dir`. */
function scaleRows(d: Draw, shape: readonly Pt[], box: readonly [number, number, number, number], size: number, line: string, lit: string, dir: number, alpha: number): void {
  const [x0, y0, x1, y1] = box;
  const rng = createRng(4177);
  d.pen.clipped(shape, () => {
    let row = 0;
    for (let y = y0; y < y1; y += size * 0.8, row++) {
      for (let cx = x0 + (row % 2) * size * 0.6; cx < x1; cx += size * 1.2) {
        const arc = Array.from({ length: 7 }, (_, i) => {
          const a = dir - 1.2 + (2.4 * i) / 6;
          return pt(cx + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.6);
        });
        d.pen.hair(arc, size * 0.13, line, alpha);
        if (rng() > 0.45) d.pen.hair(arc.slice(1, 5).map((p) => pt(p.x - Math.cos(dir) * size * 0.2, p.y - Math.sin(dir) * size * 0.2)), size * 0.12, lit, alpha * 0.9);
      }
    }
  });
}

function wing(d: Draw): void {
  const { pen } = d;
  // The rusty flight feathers under the wing's edge, stacked.
  for (let i = 0; i < 6; i++) {
    const y = 15 - i * 2.1;
    const quill = ribbon(cub(pt(6 - i, y - 6), pt(-8, y - 1), pt(-22, y - 1), pt(-37 + i * 0.7, y - 6 - i * 0.4), 16), (u) => 5.4 * Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.72)) + 0.6);
    pen.fill(quill.shape, i % 2 ? C.rust : '#c97c3e', 1);
    pen.hair(quill.bot, 0.7, C.rustDeep, 0.8);
    pen.stroke(quill.top, 0.6, INK, 0.7, false);
  }
  const shape = [...cub(pt(17, -9), pt(12, -21), pt(-10, -24), pt(-33, -13), 18), ...cub(pt(-33, -13), pt(-22, 0), pt(-6, 11), pt(8, 8), 14), ...cub(pt(8, 8), pt(16, 5), pt(19, -2), pt(17, -9), 8)];
  pen.fill(shape, C.buff, 1);
  pen.clipped(shape, () => {
    const g = pen.ctx.createLinearGradient(0, -22, 0, 12);
    g.addColorStop(0, 'rgba(255,248,220,0.7)');
    g.addColorStop(0.6, 'rgba(190,150,90,0.1)');
    g.addColorStop(1, 'rgba(110,70,30,0.6)');
    pen.ctx.fillStyle = g;
    pen.ctx.fillRect(-40, -26, 64, 42);
    // Wavy dark bars, broken by each feather.
    for (let i = 0; i < 17; i++) {
      const bx = 18 - i * 3.2;
      const bar = Array.from({ length: 13 }, (_, k) => pt(bx - 3 + 2.2 * Math.sin(k * 0.5) + 0.9 * Math.sin(k * 2.2 + i), -25 + k * 3.2));
      pen.stroke(bar, 1.45, C.bar, 0.88, false);
      pen.hair(bar.map((p) => pt(p.x - 1.3, p.y)), 0.35, C.rustDeep, 0.6);
    }
  });
  scaleRows(d, shape, [-36, -24, 20, 12], 5.4, C.bar, PAPER_FILL, Math.PI, 0.4);
  pen.stroke(closed(shape), 0.95, INK, 0.95, false);
}

export const BODY_ART: SpriteArt<'body' | 'wing'> = {
  frame: 100, res: 8, poses: ['body', 'wing'],
  draw: (d, pose) => {
    if (pose === 'wing') {
      wing(d);
      return;
    }
    const { pen } = d;
    const { ctx } = pen;
    const shape = bodyShape();
    pen.fill(shape, C.cobalt, 1);
    pen.clipped(shape, () => {
      const g = ctx.createLinearGradient(42, -16, -34, 22);
      g.addColorStop(0, C.lit);
      g.addColorStop(0.24, C.cobalt);
      g.addColorStop(0.5, C.navy);
      g.addColorStop(0.72, C.green);
      g.addColorStop(1, C.black);
      ctx.fillStyle = g;
      ctx.fillRect(-50, -40, 100, 80);
      const back = ctx.createLinearGradient(0, -30, 0, 0);
      back.addColorStop(0, 'rgba(190,180,70,0.95)');
      back.addColorStop(0.7, 'rgba(60,130,70,0.7)');
      back.addColorStop(1, 'rgba(40,110,70,0)');
      ctx.fillStyle = back;
      ctx.fillRect(-50, -40, 48, 40);
    });
    scaleRows(d, shape, [-46, -30, 46, 32], 3.6, '#0d1a4e', C.cyan, Math.PI * 0.8, 0.6);
    // The breast's underside turned from the light, in soft steps.
    for (let i = 1; i <= 9; i++) pen.crescent(shape, pt(-0.8 * i, -1.5 * i), () => pen.fill(shape, '#081030', 0.075));
    pen.crescent(shape, pt(2, 4), () => pen.fill(shape, '#8fe6ff', 0.24));
    pen.stroke(closed(shape), 1.35, INK, 1);
  },
};

/** The neck, laid out straight along +x from the shoulders (0) to the head (1), to be bent. */
export const NECK = { length: 90, width: 28 } as const;
export function bakeNeck(seed: number): HTMLCanvasElement {
  const res = 7;
  const { canvas, ctx } = makeCanvas(NECK.length * res, NECK.width * res);
  ctx.scale(res, res);
  const d = makeDraw(ctx, seed, 0, 0);
  const { pen } = d;
  // Across it: the nape on top (v = 0), the throat underneath.
  const g = ctx.createLinearGradient(0, 0, 0, NECK.width);
  g.addColorStop(0, C.navy);
  g.addColorStop(0.25, C.cobalt);
  g.addColorStop(0.5, C.lit);
  g.addColorStop(0.64, '#46b4ea');
  g.addColorStop(0.8, C.cobalt);
  g.addColorStop(1, C.violet);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, NECK.length, NECK.width);
  const all = [pt(0, 0), pt(NECK.length, 0), pt(NECK.length, NECK.width), pt(0, NECK.width)];
  scaleRows(d, all, [-2, 0, NECK.length + 3, NECK.width + 2], 4, '#0e1c5c', '#8feaf6', Math.PI, 0.62);
  for (const y of [0.9, NECK.width - 0.9]) pen.stroke([pt(-4, y), pt(30, y), pt(60, y), pt(NECK.length + 4, y)], 1.9, INK, 1, false);
  // The shoulders' end melts into the breast.
  ctx.globalCompositeOperation = 'destination-out';
  const fade = ctx.createLinearGradient(0, 0, 20, 0);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 20, NECK.width);
  return canvas;
}
export const NECK_RES = 7;

/** The head: origin where the neck joins it, looking along +x. */
export type Face = 'calm' | 'call' | 'smug';
function bill(d: Draw, face: Face): void {
  const { pen } = d;
  const gap = face === 'call' ? 4.4 : 0;
  if (gap > 0) {
    const mouth = [pt(16, -2), pt(27, -3.4), pt(25, 3.4), pt(16, 3)];
    pen.fill(mouth, '#8c2f3a', 1);
    pen.fill([pt(17, 1.4), pt(24, 1.2), pt(23, 2.8), pt(17, 2.8)], '#d8747a', 1);
  }
  const low = [pt(14, 1), ...cub(pt(14, 1), pt(20, 1 + gap * 0.7), pt(23, 1 + gap), pt(25.5, 1.4 + gap), 8), ...cub(pt(25.5, 1.4 + gap), pt(23, 3 + gap), pt(18, 4 + gap * 0.4), pt(13, 4), 8)];
  pen.fill(low, C.billDeep, 1);
  pen.stroke(closed(low), 0.7, INK, 0.95, false);
  const up = [pt(13, -5), ...cub(pt(13, -5), pt(21, -6.4), pt(29, -3.6 - gap * 0.2), pt(30.4, 2.2 - gap * 0.4), 12), ...cub(pt(30.4, 2.2 - gap * 0.4), pt(26, 0.6), pt(20, 0.8), pt(13, 0.8), 8)];
  pen.fill(up, C.bill, 1);
  pen.clipped(up, () => pen.fill([pt(13, -1.4), pt(30, 0.4), pt(30, 3), pt(13, 3)], C.billDeep, 0.6));
  pen.stroke(closed(up), 0.85, INK, 1, false);
  pen.stroke([pt(17, -2.8), pt(19.6, -2.6)], 0.9, INK, 0.9, false);
}

export const HEAD_ART: SpriteArt<Face> = {
  frame: 76, res: 9, poses: ['calm', 'call', 'smug'],
  draw: (d, face) => {
    const { pen } = d;
    const { ctx } = pen;
    bill(d, face);
    const skull = [...cub(pt(-9, 3), pt(-9, -10), pt(2, -14), pt(10, -10), 14), ...cub(pt(10, -10), pt(16, -7), pt(17, -2), pt(15.4, 2.4), 10), ...cub(pt(15.4, 2.4), pt(12, 8), pt(3, 11), pt(-4, 9), 10), ...cub(pt(-4, 9), pt(-8, 8), pt(-9, 6), pt(-9, 3), 6)];
    pen.fill(skull, C.cobalt, 1);
    pen.clipped(skull, () => {
      const g = ctx.createRadialGradient(3, -7, 1, 2, -1, 17);
      g.addColorStop(0, '#48aee8');
      g.addColorStop(0.5, C.cobalt);
      g.addColorStop(1, C.navy);
      ctx.fillStyle = g;
      ctx.fillRect(-12, -16, 32, 30);
    });
    scaleRows(d, skull, [-10, -14, 16, 10], 2.6, '#0e1c5c', '#8feaf6', Math.PI, 0.5);
    // Bare white skin: a stripe over the eye from the bill, a broad crescent under it; the black line between.
    const over = [...cub(pt(15.6, -4.4), pt(11, -9.6), pt(2, -10), pt(-4.6, -5.6), 14), ...cub(pt(-4.6, -5.6), pt(1, -7), pt(8, -6.4), pt(15.6, -2.6), 12)];
    const under = [...cub(pt(13.6, 0.8), pt(9, 0.6), pt(3, 0.6), pt(-3, -1.6), 12), ...cub(pt(-3, -1.6), pt(-4, 4.6), pt(5, 8.2), pt(13.6, 0.8), 14)];
    for (const patch of [over, under]) {
      pen.fill(patch, '#fffdf6', 1);
      pen.crescent(patch, pt(-0.6, -1.1), () => pen.fill(patch, '#b9c4d8', 0.7));
      pen.stroke(closed(patch), 0.5, INK, 0.75, false);
    }
    pen.stroke([pt(15.4, -1.6), pt(9, -2.8), pt(2, -3.4), pt(-5, -3.6)], 2, '#10122e', 1, false);
    const eye = pt(5.6, -3);
    pen.fill(oval(eye.x, eye.y, 3.7, 3.5, 22), '#10122e', 1);
    if (face === 'smug') {
      pen.fill(oval(eye.x, eye.y, 3.1, 2.9, 20), '#6f87b8', 1);
      pen.stroke(cub(pt(eye.x - 3, eye.y + 0.4), pt(eye.x - 1, eye.y + 2), pt(eye.x + 1, eye.y + 2), pt(eye.x + 3, eye.y + 0.2), 8), 1, '#10122e', 1, false);
    } else {
      pen.fill(oval(eye.x, eye.y, 3, 2.8, 20), '#7a4320', 1);
      pen.fill(oval(eye.x + 0.5, eye.y, 1.8, 1.8, 16), '#0a0808', 1);
      pen.dot(eye.x - 0.6, eye.y - 1.1, 0.85, PAPER_FILL, 1);
    }
    pen.stroke(skull.slice(0, 26), 1.25, INK, 1, false);
    pen.stroke(skull.slice(26, 38), 1.1, INK, 1, false);
  },
};

/** The crest: a fan of bare quills with blue-green tips, its origin on the crown, standing up (-y). */
export const CREST_ART: SpriteArt<'crest'> = {
  frame: 60, res: 9, poses: ['crest'],
  draw: (d) => {
    const { pen } = d;
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 - 0.12 + (i / (n - 1) - 0.5) * 1.45;
      const r = 21 + 2.4 * Math.sin(i * 1.9);
      const tip = pt(Math.cos(a) * r, Math.sin(a) * r);
      pen.stroke([pt(Math.cos(a) * 1, Math.sin(a) * 1), pt(tip.x * 0.55, tip.y * 0.55), tip], 0.75, INK, 1, false);
      const side = pt(-Math.sin(a), Math.cos(a));
      const web = [pt(tip.x * 0.8, tip.y * 0.8), pt(tip.x + side.x * 2.5, tip.y + side.y * 2.5), pt(tip.x * 1.12, tip.y * 1.12), pt(tip.x - side.x * 2.5, tip.y - side.y * 2.5)];
      pen.fill(web, i % 2 ? '#2a86d8' : '#1f9c9c', 1);
      pen.fill(web.map((p) => pt(p.x * 0.96, p.y * 0.96)), '#6fe0ea', 0.35);
      pen.stroke(closed(web), 0.55, INK, 0.95, false);
    }
  },
};

/** A leg, its hip at the origin, standing on a foot at LEG_DROP. */
export const LEG_DROP = 34;
export const LEG_ART: SpriteArt<'near' | 'far'> = {
  frame: 90, res: 7, poses: ['near', 'far'],
  draw: (d, pose) => {
    const { pen } = d;
    const hock = pt(-5.5, 13);
    const ankle = pt(0.5, LEG_DROP - 1.5);
    const toe = (dx: number, dy: number): void => {
      const s = ribbon(cub(ankle, pt(ankle.x + dx * 0.4, ankle.y - 0.6), pt(ankle.x + dx * 0.8, ankle.y + dy), pt(ankle.x + dx, ankle.y + dy + 1), 8), (u) => 2.4 - 1.5 * u).shape;
      pen.fill(s, C.leg, 1);
      pen.stroke(closed(s), 0.6, INK, 0.95, false);
    };
    toe(-6, 0.6);
    toe(9, -0.6);
    toe(11, 1);
    toe(8, 2.4);
    const shank = ribbon([hock, pt(-3, 21), ankle], (u) => 3.6 - 0.9 * Math.sin(Math.PI * u)).shape;
    pen.fill(shank, C.leg, 1);
    pen.clipped(shank, () => pen.fill(shank.map((p) => pt(p.x - 1.3, p.y)), C.legDeep, 0.55));
    for (let i = 1; i < 8; i++) pen.hair([pt(-6 + i * 0.75, 13 + i * 2.4), pt(-3.6 + i * 0.75, 13.4 + i * 2.4)], 0.35, INK, 0.6);
    pen.stroke(closed(shank), 0.75, INK, 1, false);
    const thigh = [...cub(pt(9, -8), pt(9, 3), pt(0, 12), pt(-4, 15), 12), ...cub(pt(-4, 15), pt(-8, 14), pt(-11, 2), pt(-9, -8), 12)];
    pen.fill(thigh, '#cdb486', 1);
    pen.clipped(thigh, () => {
      pen.fill(thigh.map((p) => pt(p.x - 6, p.y + 1)), '#7c5f3a', 0.55);
      const rng = createRng(77);
      for (let i = 0; i < 40; i++) {
        const [px, py] = [-9 + rng() * 17, -7 + rng() * 20];
        pen.hair([pt(px, py), pt(px - 1, py + 3)], 0.45, C.bar, 0.55);
      }
    });
    pen.stroke(closed(thigh), 0.85, INK, 0.95, false);
    if (pose === 'far') {
      pen.ctx.save();
      pen.ctx.globalCompositeOperation = 'source-atop';
      pen.ctx.fillStyle = 'rgba(30,30,70,0.38)';
      pen.ctx.fillRect(-45, -45, 90, 90);
      pen.ctx.restore();
    }
  },
};
