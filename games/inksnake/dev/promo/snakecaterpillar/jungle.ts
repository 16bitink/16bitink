import { makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { VIDEO } from '../short';
import { css, fbm, hex, mixRgb } from '../spidertail/noise';
import { add, cross, mul, norm, type V3 } from '../titanoboa/gl/math';
import { type Mesh, sheet, TWIG_R } from './model';

/** The rainforest round the caterpillar: an out-of-focus wall of green far behind, and the twig and its big leaves as models. */

const INK = '#1a2412';

/** The far jungle is painted bigger than the frame by this, so it can slide behind the subject. */
export const FAR_K = 1.4;

function leafShape(x: number, y: number, a: number, len: number, wid: number): Pt[] {
  const out: Pt[] = [];
  const c = Math.cos(a);
  const s = Math.sin(a);
  for (const side of [1, -1]) {
    for (let i = 0; i <= 10; i++) {
      const u = side > 0 ? i / 10 : 1 - i / 10;
      const w = side * wid * Math.sin(Math.PI * u ** 0.8) * 0.5;
      out.push({ x: x + c * len * u - s * w, y: y + s * len * u + c * w });
    }
  }
  return out;
}

const fillShape = (ctx: CanvasRenderingContext2D, pts: readonly Pt[], colour: string): void => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.fill();
};

/** Blurred by painting small and stretching: `k` px per px of the frame. */
function layer(k: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const w = VIDEO.width * FAR_K;
  const h = VIDEO.height * FAR_K;
  const big = makeCanvas(Math.round(w * 0.25), Math.round(h * 0.25));
  big.ctx.scale(0.25, 0.25);
  paint(big.ctx, w, h);
  let from = big.canvas;
  for (let r = 0.125; r > k * 0.99; r /= 2) {
    const next = makeCanvas(Math.round(w * r), Math.round(h * r));
    next.ctx.imageSmoothingQuality = 'high';
    next.ctx.drawImage(from, 0, 0, next.canvas.width, next.canvas.height);
    from = next.canvas;
  }
  for (let r = from.width / w; r < 0.24; r *= 2) {
    const next = makeCanvas(Math.round(w * r * 2), Math.round(h * r * 2));
    next.ctx.imageSmoothingQuality = 'high';
    next.ctx.drawImage(from, 0, 0, next.canvas.width, next.canvas.height);
    from = next.canvas;
  }
  return from;
}

/** The far wall of the forest, soft: dark trunks, blurred leaves, light coming through the crowns. */
export function paintFar(): HTMLCanvasElement {
  const back = layer(1 / 32, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w * 0.2, h);
    g.addColorStop(0, '#9fc46a');
    g.addColorStop(0.3, '#4f8a48');
    g.addColorStop(0.65, '#1f5638');
    g.addColorStop(1, '#0c2a22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(64);
    for (let i = 0; i < 150; i++) {
      const y = rng() * h;
      const v = rng();
      const col = mixRgb(mixRgb(hex('#b7d774'), hex('#174a34'), y / h), hex(v > 0.6 ? '#2f7a4a' : '#0e3326'), 0.25 + v * 0.45);
      fillShape(ctx, leafShape(rng() * w, y, rng() * Math.PI * 2, 260 + rng() * 420, 110 + rng() * 170), css(col));
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(${225 + rng() * 30},246,${150 + rng() * 60},${0.25 + rng() * 0.4})`;
      ctx.beginPath();
      ctx.arc(rng() * w, rng() ** 1.6 * h * 0.62, 26 + rng() * 60, 0, 7);
      ctx.fill();
    }
  });
  const mid = layer(1 / 16, (ctx, w, h) => {
    const rng = createRng(9);
    for (let i = 0; i < 26; i++) {
      const edge = rng() < 0.5 ? rng() * 0.26 : 0.74 + rng() * 0.26;
      const y = rng() * h;
      const col = mixRgb(hex('#3f8a48'), hex('#123f2c'), 0.2 + 0.7 * rng());
      const a = edge < 0.5 ? -0.5 + rng() * 1.4 : Math.PI + 0.5 - rng() * 1.4;
      fillShape(ctx, leafShape(edge * w, y, a, 300 + rng() * 260, 120 + rng() * 90), css(col));
    }
  });
  const { canvas, ctx } = makeCanvas(back.width, back.height);
  ctx.drawImage(back, 0, 0);
  ctx.globalAlpha = 0.85;
  ctx.drawImage(mid, 0, 0, back.width, back.height);
  return canvas;
}

/** A big rainforest leaf, tip to the right, drawn flat: midrib, curved side veins, hatched shade, a few holes something ate. */
export function paintLeaf(seed: number, light: string, deep: string): HTMLCanvasElement {
  const [w, h] = [2048, 1024];
  const { canvas, ctx } = makeCanvas(w, h);
  const pen = new Pen(ctx, seed, 1.6);
  const rng = createRng(seed);
  const half = (u: number): number => 470 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05) ** 0.86) ** 0.82;
  const edge = (side: number): Pt[] => Array.from({ length: 61 }, (_, i) => {
    const u = i / 60;
    return { x: 40 + 1960 * u, y: 512 + side * Math.max(2, half(u) + 7 * Math.sin(i * 1.1 + seed) * (u < 0.95 ? 1 : 0)) };
  });
  const shape = [...edge(-1), ...edge(1).reverse()];
  ctx.save();
  ctx.beginPath();
  shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, light);
  g.addColorStop(0.5, deep);
  g.addColorStop(0.52, light);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = `rgba(${fbm(x * 0.004, y * 0.004) > 0.5 ? '225,240,150' : '10,50,30'},0.05)`;
    ctx.beginPath();
    ctx.ellipse(x, y, 90 + rng() * 120, 30 + rng() * 50, rng(), 0, 7);
    ctx.fill();
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < 13; i++) {
      const x = 110 + i * 138;
      const vein = Array.from({ length: 9 }, (_, k) => ({ x: x + k * 30 + k * k * 3.4, y: 512 + side * k * 62 }));
      pen.stroke(vein, 12, INK, 0.75, false);
      pen.hair(vein.map((p) => ({ x: p.x + 9, y: p.y })), 8, '#dcec9c', 0.55);
      for (let k = 1; k < 8; k++) pen.hair([vein[k]!, { x: vein[k]!.x + 60, y: vein[k]!.y - side * 24 }, { x: vein[k]!.x + 128, y: vein[k]!.y - side * 14 }], 4, INK, 0.4);
      for (let k = 0; k < 11; k++) pen.hair([{ x: x + 26 + k * 13, y: 512 + side * (14 + k * 12) }, { x: x + 58 + k * 16, y: 512 + side * (60 + k * 22) }], 4, INK, 0.4);
    }
  }
  ctx.restore();
  pen.stroke([{ x: 0, y: 512 }, { x: 700, y: 509 }, { x: 1400, y: 515 }, { x: 1990, y: 512 }], 26, '#c9dd86', 1, false);
  pen.hair([{ x: 0, y: 526 }, { x: 900, y: 524 }, { x: 1980, y: 520 }], 7, INK, 0.8);
  pen.stroke([...shape, shape[0]!], 9, INK, 0.9, false);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(500 + rng() * 1200, rng() < 0.5 ? 250 + rng() * 90 : 690 + rng() * 90, 24 + rng() * 34, 18 + rng() * 22, rng(), 0, 7);
    ctx.fill();
  }
  return canvas;
}

/** Bark for the twig: grey-brown, long broken lines, lichen, breathing pores. */
export function paintBark(): HTMLCanvasElement {
  const [w, h] = [4096, 512];
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = '#8c6f51';
  ctx.fillRect(0, 0, w, h);
  const pen = new Pen(ctx, 8, 1.6);
  const rng = createRng(88);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = ['rgba(60,40,26,0.18)', 'rgba(205,184,146,0.22)', 'rgba(122,150,104,0.3)'][i % 3]!;
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, 60 + rng() * 160, 10 + rng() * 34, 0, 0, 7);
    ctx.fill();
  }
  for (let i = 0; i < 330; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const l = 60 + rng() * 260;
    pen.hair([{ x, y }, { x: x + l * 0.5, y: y + (rng() - 0.5) * 22 }, { x: x + l, y: y + (rng() - 0.5) * 16 }], 3 + rng() * 6, rng() < 0.75 ? '#2a1a10' : '#dcc79e', 0.75);
  }
  for (let i = 0; i < 90; i++) {
    const x = rng() * w;
    const y = rng() * h;
    pen.stroke([{ x: x - 12, y }, { x, y: y - 7 }, { x: x + 12, y }, { x, y: y + 7 }, { x: x - 12, y }], 4, '#2a1a10', 0.8, false);
  }
  return canvas;
}

/** The twig across the picture, with knots where leaves have grown. */
export const TWIG: Mesh = sheet(180, 26, (r, c) => {
  const x = -20 + (r / 180) * 40;
  const a = (c / 26) * Math.PI * 2;
  let knot = 0;
  for (const k of [-9.5, 2.6, 6.4, 12]) knot += 0.16 * Math.exp(-(((x - k) / 0.32) ** 2));
  const rad = TWIG_R * (1 + 0.05 * Math.sin(x * 2.3) + 0.03 * Math.sin(a * 3 + x)) + knot;
  // Still where the caterpillar holds it, wandering further out.
  const far = Math.max(0, Math.abs(x + 2) - 4.6);
  return [x, Math.sin(a) * rad + 0.028 * far * far * (x < 0 ? -0.35 : 0.3), Math.cos(a) * rad];
}, (r, c) => [r / 180, c / 26], true);

/** A leaf as a model: its stalk's foot, the way it points, its upper face's side, its length and width, and how far its tip droops. */
export function leafMesh(at: V3, dir: V3, face: V3, len: number, wid: number, droop: number): Mesh {
  const d = norm(dir);
  const side = norm(cross(d, face));
  const up = cross(side, d);
  return sheet(40, 16, (r, c) => {
    const u = r / 40;
    const k = (c / 16 - 0.5) * 2;
    const fold = Math.abs(k) * 0.16 * wid + 0.05 * Math.sin(u * 19 + c) * Math.abs(k);
    const p = add(at, add(mul(d, len * u), mul(side, k * wid * 0.5)));
    return [p[0] + up[0] * fold, p[1] + up[1] * fold - droop * u * u, p[2] + up[2] * fold];
  }, (r, c) => [r / 40, c / 16], false);
}

/** The leaves of the wide shots: the giant one the caterpillar is measured by, and its neighbours. */
export const LEAVES: readonly { readonly mesh: Mesh; readonly kind: 0 | 1 }[] = [
  { mesh: leafMesh([2.6, 0.2, -0.6], [0.16, -1, -0.12], [-0.15, 0.1, 1], 14.5, 6.6, 0.4), kind: 0 },
  { mesh: leafMesh([-9.5, 0.1, -0.8], [0.12, -1, -0.2], [0.35, 0.1, 1], 12, 5.4, 0.6), kind: 1 },
  { mesh: leafMesh([2.8, 0.5, -0.8], [0.75, 0.8, -0.3], [-0.2, 0.3, 1], 11, 5, 3), kind: 1 },
  { mesh: leafMesh([-9.3, 0.4, -1], [0.55, 0.9, -0.3], [0, 0.2, 1], 10, 4.6, 2), kind: 0 },
];
