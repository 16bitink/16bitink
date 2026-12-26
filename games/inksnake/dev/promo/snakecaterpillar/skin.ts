import { makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { fbm, hex, mixRgb, type Rgb, sstep, vnoise } from '../spidertail/noise';
import { CAPSULE, EYE, FOLDS, LENGTH, texU } from './model';

/**
 * The caterpillar's skin, painted flat with the game's pen and laid round the
 * model: across (x) it runs from the tail to the tip of the head, down (y)
 * once round the body with the middle of the underside half way. What makes
 * the "viper" is all here, on the underside of the front: the scale-like
 * marks, the false eyes with their white glints, the pale "lip" plates with
 * the dark "mouth" line, the small true legs folded flat along the "snout",
 * and the real little head at the very tip.
 */
const SIZE = 4096;
const INK = '#1d140d';

const X = (d: number): number => texU(1 - d / LENGTH) * SIZE;
const Y = (phi: number): number => (phi / 360 + 0.5) * SIZE;
const P = (d: number, phi: number): Pt => ({ x: X(d), y: Y(phi) });
/** px per unit along the head end, and px per degree round it. */
const PER_D = X(0.5) - X(1.5);
const PER_PHI = SIZE / 360;

const C = {
  crown: hex('#5f4a30'), crownLit: hex('#8b7045'), saddle: hex('#36230f'), band: hex('#7c5a28'), bandLit: hex('#a47c3a'),
  gold: hex('#e9b431'), cream: hex('#f6e3a0'), pale: hex('#cfc7a4'), paleDeep: hex('#a49d78'), moss: hex('#8f9468'), capsule: hex('#f2e6c2'),
} as const;

/** The washes under the pen lines. */
function wash(d: number, phi: number): Rgb {
  const a = Math.abs(phi);
  const s = 1 - d / LENGTH;
  const n = fbm(d * 2.1 + 7, phi * 0.045 + 20, 4);
  const edge = 60 + (n - 0.5) * 14 + (d < 2.7 ? 10 : 0);
  const fold = Math.min(...FOLDS.map((f) => Math.abs(s - f)));
  const saddle = d > 2.6 ? 1 - sstep(0.008, 0.02, fold + (n - 0.5) * 0.012) : 0;
  let top = mixRgb(C.band, C.bandLit, sstep(0.3, 0.7, n));
  top = mixRgb(top, C.saddle, saddle * 0.72 * (1 - sstep(38, 56, a)));
  const head = 1 - sstep(2.3, 2.9, d);
  const crown = mixRgb(C.crown, C.crownLit, sstep(0.35, 0.75, n) * 0.7);
  top = mixRgb(top, crown, head);
  const side = mixRgb(C.gold, C.cream, sstep(66, 112, a) * (0.7 + 0.3 * head));
  const back = mixRgb(mixRgb(C.pale, C.paleDeep, sstep(0.38, 0.66, n)), C.moss, 0.3 * vnoise(d * 1.3, a * 0.05));
  let c = mixRgb(top, side, sstep(edge - 3, edge + 3, a));
  c = mixRgb(c, mixRgb(back, C.cream, head * 0.75), sstep(104 + head * 34, 116 + head * 44, a + (n - 0.5) * 16));
  const tip = 1 - sstep(CAPSULE - 0.02, CAPSULE + 0.02, d);
  return mixRgb(c, mixRgb(C.capsule, C.crown, 0.86 * (1 - sstep(48, 104, a + (n - 0.5) * 30))), tip);
}

function paintWash(ctx: CanvasRenderingContext2D): void {
  const n = 768;
  const { canvas, ctx: small } = makeCanvas(n, n);
  const img = small.createImageData(n, n);
  // texU runs evenly on each side of its knee: turn it round.
  for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n;
    const s = u < texU(0.66) ? (u / texU(0.66)) * 0.66 : 0.66 + ((u - texU(0.66)) / (1 - texU(0.66))) * 0.34;
    for (let y = 0; y < n; y++) {
      const c = wash((1 - s) * LENGTH, ((y + 0.5) / n - 0.5) * 360);
      img.data.set([c[0], c[1], c[2], 255], (y * n + x) * 4);
    }
  }
  small.putImageData(img, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, SIZE, SIZE);
}

const css = (c: Rgb, a = 1): string => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/** One fake scale: a rounded lozenge, pale at its root and inked round its tip, a light keel down it. `w`, `h`: its half sizes in px. */
function scaleMark(pen: Pen, x: number, y: number, w: number, h: number, fill: string, line: number): void {
  const shape: Pt[] = [{ x: x - w, y }, { x: x - w * 0.4, y: y - h * 0.85 }, { x: x + w * 0.5, y: y - h * 0.7 }, { x: x + w, y }, { x: x + w * 0.5, y: y + h * 0.7 }, { x: x - w * 0.4, y: y + h * 0.85 }];
  pen.fill(shape, fill, 0.62);
  pen.hair([shape[1]!, shape[2]!, shape[3]!, shape[4]!, shape[5]!], line, INK, 0.72);
  pen.hair([{ x: x - w * 0.6, y }, { x: x + w * 0.45, y }], line * 0.8, '#f3e2b4', 0.5);
}

function bodyScales(pen: Pen, rng: () => number): void {
  // Along the body the picture is squeezed: work out each mark's px from units.
  const along = (X(4) - X(5));
  const step = 0.15;
  for (let d = 8.2, row = 0; d > 2.75; d -= step, row++) {
    for (let phi = -56; phi <= 56; phi += 11.5) {
      const f = phi + (row % 2) * 5.75;
      if (Math.abs(f) > 58) continue;
      const v = rng();
      const c = mixRgb(C.band, v > 0.5 ? C.bandLit : C.saddle, 0.3 + 0.4 * v);
      scaleMark(pen, X(d) + (rng() - 0.5) * 4, Y(f), along * step * 0.62, 6.2 * PER_PHI, css(c), 5);
    }
  }
}

function crownScales(pen: Pen, rng: () => number): void {
  const step = 0.125;
  for (let d = 2.78, row = 0; d > 1.12; d -= step, row++) {
    const pitch = d > 2.2 ? 9 : 7.4;
    for (let i = -8; i <= 8; i++) {
      const f = (i + (row % 2) * 0.5) * pitch;
      if (Math.abs(f) > 66 || inEye(d, f, 1.18)) continue;
      const v = rng();
      const c = mixRgb(C.crown, v > 0.55 ? C.crownLit : C.saddle, 0.25 + 0.5 * v);
      scaleMark(pen, X(d) + (rng() - 0.5) * 8, Y(f), PER_D * step * 0.6, pitch * 0.52 * PER_PHI, css(c), 5);
      // The pale dashes over the "brow".
      if (d < 2.45 && rng() < 0.6) pen.hair([{ x: X(d) - 26, y: Y(f) - 6 }, { x: X(d) + 20, y: Y(f) - 2 }], 7, '#f7efd9', 0.8);
    }
  }
}

const inEye = (d: number, phi: number, k: number): boolean => ((d - EYE.d) / (EYE.rd * k)) ** 2 + ((Math.abs(phi) - EYE.phi) / (EYE.rphi * k)) ** 2 < 1;

/** The row of plates under the eye that reads as a viper's lips, and the row below it, with the "mouth" between. */
function lips(pen: Pen, side: 1 | -1, rng: () => number): void {
  const mouth = (d: number): number => side * (112 - 5 * Math.sin(Math.min(1, d / 2.2) * Math.PI) - 13 * sstep(1.75, 2.3, d));
  const rows: readonly (readonly [(d: number) => number, (d: number) => number])[] = [
    [(d) => side * (d < 1.15 ? 58 + 22 * sstep(0.5, 1.1, d) : 82 + 3 * Math.sin(d * 5)), mouth],
    [mouth, (d) => side * (146 + 6 * Math.sin(d * 3))],
  ];
  rows.forEach(([a, b], row) => {
    let d = CAPSULE + 0.03;
    while (d < 2.3) {
      const w = 0.2 + rng() * 0.08 + d * 0.03;
      const e = d + w;
      const lean = 0.05 * (row ? 1 : -1);
      const shape = [P(d + 0.015, a(d)), P((d + e) / 2, a((d + e) / 2) - side * 1.2), P(e - 0.015, a(e)), P(e - 0.012 + lean, (a(e) + b(e)) / 2), P(e - 0.015 + lean, b(e)), P((d + e) / 2, b((d + e) / 2) + side * 1), P(d + 0.015 + lean, b(d)), P(d + 0.012 + lean, (a(d) + b(d)) / 2)];
      pen.fill(shape, css(mixRgb(C.cream, C.gold, 0.12 + 0.3 * rng() + (row ? 0 : 0.14))), 0.9);
      pen.clipped(shape, () => {
        const mid = P((d + e) / 2, a(d) * 0.65 + b(d) * 0.35);
        const g = pen.ctx.createRadialGradient(mid.x, mid.y, 6, mid.x, mid.y, w * PER_D * 0.8);
        g.addColorStop(0, 'rgba(255,252,232,0.75)');
        g.addColorStop(0.6, 'rgba(255,248,214,0.1)');
        g.addColorStop(1, 'rgba(120,74,20,0.42)');
        pen.ctx.fillStyle = g;
        pen.ctx.fillRect(mid.x - 400, mid.y - 500, 800, 1000);
      });
      pen.stroke([...shape, shape[0]!], 9, INK, 0.92, false);
      d = e;
    }
  });
  const line = Array.from({ length: 16 }, (_, i) => P(0.02 + i * 0.152, mouth(0.02 + i * 0.152)));
  pen.stroke(line, 24, INK, 1, false);
  // Right round the front, so that the two sides meet in one wide mouth.
  const { ctx } = pen;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const p = P(i * 0.03, mouth(i * 0.03) - side * 14 * (1 - i / 24));
    ctx.lineWidth = 17;
    if (i === 0) ctx.moveTo(X(0), p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  pen.hair(line.map((p) => ({ x: p.x, y: p.y + side * 17 })), 6, '#fff6d8', 0.75);
}

/** The false eye wide open: a glossy black ball with a rim and the white marks that pass for wet glints. */
function openEye(pen: Pen, side: 1 | -1): void {
  const { ctx } = pen;
  const at = P(EYE.d, side * EYE.phi);
  const rx = EYE.rd * PER_D;
  const ry = EYE.rphi * PER_PHI;
  const ring = (k: number, n = 40): Pt[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    // A little pointed towards the snout, heavy-browed above.
    const brow = 1 - 0.34 * Math.max(0, -Math.sin(a) * side) ** 1.4;
    return { x: at.x + Math.cos(a) * rx * k * (Math.cos(a) > 0 ? 1.1 : 1), y: at.y + Math.sin(a) * ry * k * brow };
  });
  pen.fill(ring(1.3), '#2a1a0c', 0.55);
  pen.fill(ring(1.2), '#d99a1c', 1);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2;
    pen.hair([{ x: at.x + Math.cos(a) * rx * 1.02, y: at.y + Math.sin(a) * ry * 1.02 }, { x: at.x + Math.cos(a) * rx * 1.18, y: at.y + Math.sin(a) * ry * 1.14 }], 5, '#5b3407', 0.7);
  }
  pen.stroke([...ring(1.22), ring(1.22)[0]!], 13, INK, 1, false);
  pen.fill(ring(1.04), '#070505', 1);
  ctx.save();
  const g = ctx.createRadialGradient(at.x - rx * 0.1, at.y + side * ry * 0.4, 10, at.x, at.y, rx);
  g.addColorStop(0, 'rgba(88,66,110,0.6)');
  g.addColorStop(0.55, 'rgba(38,30,52,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // A heavy brow over it.
  const brow = Array.from({ length: 13 }, (_, i) => P(EYE.d + EYE.rd * 1.45 - i * 0.075, side * (EYE.phi - 20.5 + 4.5 * (i / 12) ** 2 + 3 * (1 - i / 12) ** 2)));
  pen.stroke(brow, 44, INK, 1, false);
  pen.hair(brow.map((p) => ({ x: p.x, y: p.y - side * 24 })), 15, '#d9b878', 0.9);
  // The painted glints, high and to the back, as on the living animal.
  for (const [dx, dy, r] of [[-0.36, -0.3, 0.19], [0.0, -0.42, 0.12], [-0.62, 0.02, 0.09], [0.26, -0.36, 0.065]] as const) {
    const q: Pt[] = Array.from({ length: 16 }, (_, i) => ({ x: at.x + dx * rx + Math.cos((i / 16) * Math.PI * 2) * r * rx, y: at.y + side * dy * ry + Math.sin((i / 16) * Math.PI * 2) * r * rx * 0.86 }));
    pen.fill(q, '#fffdf6', 1);
  }
  // The small dark patch in front of it.
  const pit = P(0.98, side * 57);
  const small = Array.from({ length: 18 }, (_, i) => ({ x: pit.x + Math.cos((i / 18) * Math.PI * 2) * 62, y: pit.y + Math.sin((i / 18) * Math.PI * 2) * 54 }));
  pen.fill(small.map((p) => ({ x: pit.x + (p.x - pit.x) * 1.3, y: pit.y + (p.y - pit.y) * 1.3 })), '#d99a1c', 0.9);
  pen.fill(small, '#0b0807', 1);
  pen.dot(pit.x - 22, pit.y - side * 24, 10, '#fffdf6', 0.9);
}

/** The same place while the caterpillar is calm: only a dark crease in the folded skin. */
function shutEye(pen: Pen, side: 1 | -1): void {
  const lid = (k: number): Pt[] => Array.from({ length: 11 }, (_, i) => P(EYE.d + EYE.rd * (1 - i / 5), side * (EYE.phi + k * Math.sin((i / 10) * Math.PI))));
  pen.fill([...lid(-9), ...[...lid(9)].reverse()], '#6d5430', 0.9);
  pen.stroke(lid(1), 22, '#150e08', 1, false);
  for (const k of [-9, -5, 6, 10]) pen.hair(lid(k), 7, INK, 0.7);
}

/** The three pairs of true legs, folded flat and curled along the "snout", glinting blue: they pass for its rough scales. */
function foldedLegs(pen: Pen, rng: () => number): void {
  // Rough skin under them first.
  for (let i = 0; i < 230; i++) {
    const d = 0.3 + rng() * 0.95;
    const f = (rng() - 0.5) * 2 * (34 + 26 * d);
    const c = mixRgb(C.crown, rng() > 0.5 ? C.crownLit : C.saddle, 0.3 + rng() * 0.4);
    scaleMark(pen, X(d), Y(f), 40 + rng() * 26, 24 + rng() * 14, css(c), 4.5);
  }
  for (const [i, d] of [1.06, 0.8, 0.54].entries()) {
    for (const side of [1, -1] as const) {
      const w = 50 - i * 6;
      const mid = [P(d + 0.16, side * 40), P(d + 0.03, side * 34), P(d - 0.07, side * 21), P(d - 0.02, side * 8), P(d + 0.08, side * 4)];
      const over = mid.map((p, k) => ({ x: p.x + w * (1 - k * 0.17), y: p.y - side * w * 0.3 }));
      const under = mid.map((p, k) => ({ x: p.x - w * (1 - k * 0.17), y: p.y + side * w * 0.3 }));
      const shape = [...over, ...[...under].reverse()];
      pen.fill(shape, '#7d6046', 1);
      pen.fill([...over.slice(1, 4), ...mid.slice(1, 4).reverse()], '#a58462', 0.9);
      pen.fill([...under.slice(0, 2), ...mid.slice(0, 2).reverse()], '#6f8fc4', 0.7);
      pen.stroke([...over], 9, INK, 0.95, false);
      pen.stroke([...under], 9, INK, 0.95, false);
      for (const k of [1, 2, 3]) pen.hair([over[k]!, under[k]!], 7, INK, 0.85);
    }
  }
  // The dark spots in front, where a snake's nostrils would be.
  for (const side of [1, -1] as const) {
    const q = P(0.4, side * 40);
    pen.fill(Array.from({ length: 16 }, (_, i) => ({ x: q.x + Math.cos((i / 16) * Math.PI * 2) * 38, y: q.y + Math.sin((i / 16) * Math.PI * 2) * 32 })), '#0b0807', 1);
  }
}

/** The real head: a pale little capsule with its seams, its true eyes only dots. */
function realHead(pen: Pen): void {
  const rim = Array.from({ length: 41 }, (_, i) => P(CAPSULE, i * 9 - 180));
  pen.stroke(rim, 11, INK, 0.9, false);
  // Its upper half is as brown and rough as the crown.
  const rng = createRng(19);
  for (let i = 0; i < 90; i++) {
    const c = mixRgb(C.crown, rng() > 0.5 ? C.crownLit : C.saddle, 0.3 + rng() * 0.4);
    scaleMark(pen, X(0.07 + rng() * (CAPSULE - 0.07)), Y((rng() - 0.5) * 118), 30, 46, css(c), 4);
  }
  pen.stroke([P(CAPSULE, 0), P(0.21, 0), P(0.16, 0)], 8, INK, 0.9, false);
  for (const side of [1, -1] as const) {
    pen.stroke([P(0.17, 0), P(0.11, side * 22), P(0.04, side * 34)], 9, INK, 0.9, false);
    for (const f of [70, 116, 150]) pen.hair([P(CAPSULE - 0.01, side * f), P(0.16, side * (f - 3)), P(0.05, side * (f - 10))], 10, '#6b4f2a', 0.8);
    for (const [d, f] of [[0.15, 66], [0.13, 74], [0.11, 82], [0.15, 84], [0.18, 76]] as const) pen.dot(P(d, side * f).x, P(d, side * f).y, 10, INK, 1);
  }
}

/** The back and flanks: dead-leaf flecks, a vein down the middle with side veins, the breathing holes. */
function leafBack(pen: Pen, rng: () => number): void {
  for (let i = 0; i < 1500; i++) {
    const d = 0.6 + rng() * 7.7;
    const a = 116 + rng() * 64;
    const side = rng() < 0.5 ? 1 : -1;
    if (d < 2.4 && a < 150) continue;
    const p = P(d, side * a);
    const l = 5 + rng() * 22;
    pen.hair([{ x: p.x - l * 0.35, y: p.y }, { x: p.x + l * 0.35, y: p.y + (rng() - 0.5) * 34 }], 3 + rng() * 4, rng() < 0.7 ? '#4b4028' : '#f4eed4', 0.55);
  }
  for (const f of FOLDS) {
    const d = (1 - f) * LENGTH;
    pen.stroke(Array.from({ length: 31 }, (_, i) => P(d + 0.02 * Math.sin(i), i * 12 - 180)), 9, INK, 0.75, false);
    for (const side of [1, -1] as const) {
      pen.hair([P(d - 0.1, side * 179), P(d - 0.3, side * 150), P(d - 0.55, side * 118)], 7, '#6b5a36', 0.75);
      const q = P(d - 0.3, side * 92);
      const hole = (k: number): Pt[] => Array.from({ length: 14 }, (_, i) => ({ x: q.x + Math.cos((i / 14) * Math.PI * 2) * 13 * k, y: q.y + Math.sin((i / 14) * Math.PI * 2) * 60 * k }));
      if (d < 2.9) continue;
      pen.fill(hole(1.5), '#fff3c4', 0.9);
      pen.fill(hole(1), '#2a1608', 1);
    }
  }
  for (const side of [1, -1] as const) pen.hair(Array.from({ length: 30 }, (_, i) => P(8.3 - i * 0.2, side * (178.5 + 0.4 * Math.sin(i)))), 10, '#6b5a36', 0.8);
  // The hard edge between the "snake's back" and its yellow flank.
  for (const side of [1, -1] as const) {
    pen.stroke(Array.from({ length: 70 }, (_, i) => P(8.3 - i * 0.08, side * (60 + 2.5 * Math.sin(i * 1.3)))), 9, INK, 0.7, false);
    for (let i = 0; i < 90; i++) pen.hair([P(8.2 - i * 0.061, side * 63), P(8.2 - i * 0.061 - 0.05, side * (70 + rng() * 12))], 5, '#8a5a12', 0.6);
  }
}

/** The whole skin, with the false eyes open (the "snake") or folded away (the caterpillar at rest). */
export function paintSkin(open: boolean): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE, SIZE);
  paintWash(ctx);
  const pen = new Pen(ctx, 77, 2.4);
  const rng = createRng(411);
  leafBack(pen, rng);
  bodyScales(pen, rng);
  crownScales(pen, rng);
  lips(pen, 1, rng);
  lips(pen, -1, rng);
  foldedLegs(pen, rng);
  for (const side of [1, -1] as const) (open ? openEye : shutEye)(pen, side);
  realHead(pen);
  return canvas;
}

/**
 * The front of the head seen face on, crown at the top: rough brown "snout",
 * two dark spots for nostrils, pale "lip" plates over one wide "mouth", a pale chin.
 */
export function paintNose(): HTMLCanvasElement {
  const n = 1024;
  const { canvas, ctx } = makeCanvas(n, n);
  const pen = new Pen(ctx, 23, 1.6);
  const rng = createRng(230);
  const g = ctx.createLinearGradient(0, 0, 0, n);
  for (const [at, c] of [[0, '#6f5838'], [0.3, '#7f6742'], [0.36, '#e3b850'], [0.6, '#f4e2a4'], [0.72, '#f6eac0'], [1, '#d9c88e']] as const) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);
  // The crown comes down over the nose in the middle.
  const cap = Array.from({ length: 25 }, (_, i) => ({ x: (i / 24) * n, y: 370 + 95 * Math.sin((i / 24) * Math.PI) ** 2 }));
  const crown = [{ x: 0, y: 0 }, { x: n, y: 0 }, ...[...cap].reverse()];
  pen.fill(crown, '#75603d', 1);
  pen.clipped(crown, () => {
    for (let y = 20; y < 500; y += 44) {
      for (let x = (y / 44) % 2 < 1 ? 0 : 32; x < n; x += 64) {
        const c = mixRgb(C.crown, rng() > 0.5 ? C.crownLit : C.saddle, 0.25 + rng() * 0.45);
        const p = { x: x + (rng() - 0.5) * 14, y: y + (rng() - 0.5) * 12 };
        const shape = [{ x: p.x - 34, y: p.y - 22 }, { x: p.x + 34, y: p.y - 22 }, { x: p.x + 30, y: p.y + 12 }, { x: p.x, y: p.y + 32 }, { x: p.x - 30, y: p.y + 12 }];
        pen.fill(shape, css(c), 0.8);
        pen.hair([shape[1]!, shape[2]!, shape[3]!, shape[4]!, shape[0]!], 5, INK, 0.75);
      }
    }
  });
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  const solid = (pts: readonly Pt[], width: number): void => {
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  };
  solid(cap, 9);
  const mouth = (x: number): number => 664 - 26 * Math.sin((x / n) * Math.PI) ** 2;
  // One plate in the middle, a long one each side of it: few and uneven, so that they read as scales and not as teeth.
  for (const side of [-1, 1]) {
    for (const [a, b, lean] of [[96, 168, 34], [318, 372, 12]] as const) {
      const at = (x: number): number => n / 2 + side * x;
      const top = 370 + 95 * Math.sin((at(a) / n) * Math.PI) ** 2;
      const line = [{ x: at(a), y: top }, { x: at((a + b) / 2 + lean * 0.4), y: top + (mouth(at(b)) - top) * 0.45 }, { x: at(b), y: mouth(at(b)) }];
      solid(line, 6);
      pen.hair(line.map((p) => ({ x: p.x + 9, y: p.y })), 6, '#fff3c4', 0.6);
    }
    solid([{ x: n / 2 + side * 190, y: 690 }, { x: n / 2 + side * 120, y: 780 }, { x: n / 2 + side * 26, y: 850 }, { x: n / 2 + side * 6, y: 960 }], 5);
  }
  // Freckles, and shade gathering along the mouth.
  for (let i = 0; i < 150; i++) pen.dot(rng() * n, 480 + rng() * 480, 2 + rng() * 5, '#8a6426', 0.5);
  const fold = ctx.createLinearGradient(0, 560, 0, 740);
  fold.addColorStop(0, 'rgba(110,66,16,0)');
  fold.addColorStop(0.5, 'rgba(110,66,16,0.55)');
  fold.addColorStop(1, 'rgba(110,66,16,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(0, 560, n, 180);
  solid(Array.from({ length: 33 }, (_, i) => ({ x: (i / 32) * n, y: mouth((i / 32) * n) })), 20);
  pen.hair(Array.from({ length: 20 }, (_, i) => ({ x: 60 + i * 47, y: mouth(60 + i * 47) + 17 })), 7, '#fffbe2', 0.8);
  for (const x of [338, 686]) {
    pen.fill(Array.from({ length: 20 }, (_, i) => ({ x: x + Math.cos((i / 20) * Math.PI * 2) * 40, y: 372 + Math.sin((i / 20) * Math.PI * 2) * 27 })), '#0b0807', 1);
    pen.hair([{ x: x - 44, y: 346 }, { x, y: 332 }, { x: x + 44, y: 346 }], 8, '#cbb078', 0.9);
  }
  return canvas;
}

/** Where the skin is wet and shiny: white on the false eyes, a dull grey elsewhere. */
export function paintGloss(): HTMLCanvasElement {
  const n = 1024;
  const { canvas, ctx } = makeCanvas(n, n);
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(0, 0, n, n);
  ctx.scale(n / SIZE, n / SIZE);
  ctx.fillStyle = '#ffffff';
  for (const side of [1, -1] as const) {
    for (const [d, f, rx, ry] of [[EYE.d, EYE.phi, EYE.rd * PER_D * 1.02, EYE.rphi * PER_PHI * 1.02], [0.98, 57, 60, 52]] as const) {
      ctx.beginPath();
      ctx.ellipse(X(d), Y(side * f), rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}

/** The legs' skin: fleshy stubs banded like the flank (left half of the sheet's height), and the thin dark true legs and horn. */
export function paintLegs(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#d8a93e');
  g.addColorStop(0.7, '#e9c978');
  g.addColorStop(0.86, '#c9a05a');
  g.addColorStop(0.9, '#e2b7a0');
  g.addColorStop(1, '#f0d2bd');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#6b4a30';
  ctx.fillRect(0, 256, 512, 256);
  const pen = new Pen(ctx, 5, 1.5);
  for (const x of [90, 190, 290, 380]) pen.stroke([{ x, y: 0 }, { x: x + 14, y: 128 }, { x, y: 255 }], 7, INK, 0.65, false);
  for (let i = 0; i < 60; i++) pen.hair([{ x: 452, y: i * 4.3 }, { x: 478, y: i * 4.3 + 1 }], 3, INK, 0.8);
  for (const x of [120, 250, 380]) pen.stroke([{ x, y: 260 }, { x: x + 10, y: 384 }, { x, y: 508 }], 12, INK, 0.9, false);
  return canvas;
}
