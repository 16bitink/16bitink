import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, within } from '../../pelican/art/ink';
import { dab, softLine, taper } from '../../seal/art/paint';
import { bake, fillFrame, hatch, leaf, vertical } from './brushes';
import { cloud, paintHill, ridge, wood } from './land';

/** Scene 8's stage: the berry bush, the leaf with the ruler on it, the evening island. */

export function bush(ctx: CanvasRenderingContext2D, which: 'a' | 'b'): void {
  ctx.drawImage(which === 'a' ? wood('a', ['#cfe89a', '#5f9f5a', '#234f34'], '244,250,170') : wood('b', ['#f3dc9c', '#8fae5c', '#335c3a'], '255,240,180'), 0, 0);
}

export function berry(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, boil: number): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ff9c84');
  g.addColorStop(0.4, '#e23b36');
  g.addColorStop(1, '#7d1220');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  inkLine(ctx, Array.from({ length: 22 }, (_, i) => ({ x: x + Math.cos((i / 22) * Math.PI * 2) * r, y: y + Math.sin((i / 22) * Math.PI * 2) * r })), 2, 0.88, boil, true);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.4, y - r * 0.46, r * 0.2, r * 0.12, -0.7, 0, Math.PI * 2);
  ctx.fill();
  dab(ctx, x + r * 0.3, y + r * 0.6, r * 0.5, '255,150,120', 0.35);
}

function limb(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, c: Pt, d: Pt, w0: number, w1: number, boil: number): void {
  const line = cubic(a, b, c, d, 30);
  taper(ctx, line, w0, w1, '#6b4a2e', 1);
  taper(ctx, line.map((p) => ({ x: p.x, y: p.y - w0 * 0.2 })), w0 * 0.34, w1 * 0.3, '#c69a66', 0.8);
  taper(ctx, line.map((p) => ({ x: p.x, y: p.y + w0 * 0.27 })), w0 * 0.3, w1 * 0.3, '#331d10', 0.65);
  for (const s of [-0.5, 0.5]) inkLine(ctx, line.map((p, i) => ({ x: p.x, y: p.y + s * (w0 + (w1 - w0) * (i / 30)) })), 2.6, 0.88, boil);
  for (let i = 2; i < 29; i += 2) softLine(ctx, [{ x: line[i]!.x - 26, y: line[i]!.y + ((i * 7) % 11) - 5 }, { x: line[i]!.x + 18, y: line[i]!.y + ((i * 5) % 9) - 4 }], 1.8, '#2b180d', 0.6, 1);
}

/**
 * The branch the bird stands on (its top at y 832 under x 900–1200), with leaves and berries.
 * `drop`: the arrival set instead: the perch high up and a broad leaf below for the snail to land on
 * (its top at y ~806); `low`: only that leaf.
 */
export function leafBench(ctx: CanvasRenderingContext2D, t: number, boil: number, drop = false, low = false): void {
  const s = Math.sin(t * 1.3) * 5;
  if (!drop) {
    limb(ctx, { x: -80, y: 930 }, { x: 500, y: 800 }, { x: 1100, y: 890 }, { x: 2050, y: 760 }, 74, 40, boil);
    const spots: readonly (readonly [number, number, number, number, number])[] = [
      [250, 885, 90, 1040, 150], [330, 870, 470, 690, 130], [560, 850, 420, 1030, 140], [1560, 840, 1780, 1000, 150], [1480, 820, 1640, 620, 120], [1700, 815, 1920, 700, 150], [1300, 860, 1230, 1040, 130], [820, 850, 760, 1040, 120],
    ];
    for (const [x, y, x1, y1, w] of spots) leaf(ctx, { x, y }, { x: x1 + s, y: y1 + s }, w, '#2f7a3a', '#7cc04a', boil, 2.6);
    for (const [x, y] of [[1560, 905], [1625, 930], [1590, 975], [455, 925], [515, 955], [470, 990]] as const) {
      inkLine(ctx, [{ x: x - 10, y: y - 70 }, { x, y: y - 20 }], 4, 0.9, boil);
      berry(ctx, x + s * 0.5, y, 36, boil);
    }
    // The twig that carries the berry in reach.
    limb(ctx, { x: 1760, y: 800 }, { x: 1690, y: 610 }, { x: 1540, y: 520 }, { x: 1400, y: 480 }, 22, 8, boil);
    leaf(ctx, { x: 1590, y: 545 }, { x: 1560 + s, y: 370 }, 100, '#2f7a3a', '#8bcc55', boil, 2.6);
    leaf(ctx, { x: 1670, y: 620 }, { x: 1830 + s, y: 520 }, 110, '#2f7a3a', '#8bcc55', boil, 2.6);
    return;
  }
  if (!low) {
    limb(ctx, { x: -80, y: 500 }, { x: 400, y: 560 }, { x: 900, y: 550 }, { x: 1330, y: 470 }, 46, 14, boil);
    for (const [x, y, x1, y1] of [[300, 530, 200, 380], [420, 545, 520, 690], [1230, 500, 1390, 400], [180, 520, 90, 680]] as const) leaf(ctx, { x, y }, { x: x1 + s, y: y1 + s }, 120, '#2f7a3a', '#8bcc55', boil, 2.6);
  }
  leaf(ctx, { x: 60, y: 990 }, { x: 760 + s, y: 1120 }, 300, '#1f5a2e', '#4f9440', boil, 3);
  leaf(ctx, { x: 2040, y: 1010 }, { x: 1240 + s, y: 1130 }, 320, '#1f5a2e', '#4f9440', boil, 3);
  broadLeaf(ctx, boil);
}

/** A broad leaf seen almost edge on, its upper face a flat stage at y ~800. */
function broadLeaf(ctx: CanvasRenderingContext2D, boil: number): void {
  const back = cubic({ x: 420, y: 850 }, { x: 720, y: 740 }, { x: 1500, y: 730 }, { x: 1880, y: 800 }, 30);
  const front = cubic({ x: 1880, y: 800 }, { x: 1560, y: 930 }, { x: 760, y: 950 }, { x: 420, y: 850 }, 30);
  const shape = [...back, ...front];
  fillShape(ctx, shape.map((p) => ({ x: p.x, y: p.y + 24 })), '#1c4a26');
  fillShape(ctx, shape, vertical(ctx, 740, 930, [[0, '#a7da62'], [0.5, '#79bd4a'], [1, '#3f8a3c']]));
  within(ctx, shape, () => {
    const mid = cubic({ x: 420, y: 850 }, { x: 800, y: 836 }, { x: 1500, y: 820 }, { x: 1880, y: 800 }, 24);
    for (let i = 2; i < 23; i += 2) for (const v of [-1, 1]) softLine(ctx, [mid[i]!, { x: mid[i]!.x + 120, y: mid[i]!.y + v * 90 }], 4, v < 0 ? '#e2f7a4' : '#245f2c', 0.6, 1);
    softLine(ctx, mid, 9, '#e9fab4', 0.9, 2);
  });
  taper(ctx, [{ x: 430, y: 850 }, { x: 260, y: 890 }, { x: -40, y: 960 }], 26, 34, '#5f8a3a', 1);
  inkLine(ctx, shape, 3.2, 0.9, boil, true);
}

/** The leaf on a ruler: the snail (feet at y ~716, x ~1000) and the 0.1 in mark under it. */
export function rulerLeaf(ctx: CanvasRenderingContext2D, boil: number, mark: number): void {
  const wood0 = [{ x: -700, y: 800 }, { x: 2700, y: 770 }, { x: 2700, y: 1400 }, { x: -700, y: 1400 }];
  fillShape(ctx, wood0, vertical(ctx, 780, 1300, [[0, '#f7d98c'], [0.25, '#eabf62'], [1, '#a8742f']]));
  hatch(ctx, wood0, -0.01, 26, 2, 0.3, '#7a4a18', 8);
  inkLine(ctx, wood0, 4, 0.9, boil, true);
  // Tenths of an inch, huge: 430 px a tenth.
  for (let i = -45; i <= 55; i++) {
    const x = 1000 + (i - 5) * 43;
    const main = i % 10 === 0;
    const y = 789 - (x - 1000) * 0.0088;
    inkLine(ctx, [{ x, y }, { x, y: y + (main ? 130 : i % 5 === 0 ? 92 : 58) }], main ? 7 : 4, 0.9, boil);
  }
  const shape = [...cubic({ x: 420, y: 728 }, { x: 720, y: 640 }, { x: 1300, y: 640 }, { x: 1660, y: 700 }, 24), ...cubic({ x: 1660, y: 700 }, { x: 1360, y: 810 }, { x: 700, y: 820 }, { x: 420, y: 728 }, 24)];
  fillShape(ctx, shape.map((p) => ({ x: p.x + 6, y: p.y + 26 })), 'rgba(80,44,10,0.45)');
  fillShape(ctx, shape, vertical(ctx, 640, 810, [[0, '#a9dc64'], [0.6, '#6fb246'], [1, '#337a38']]));
  within(ctx, shape, () => {
    for (let i = 0; i < 12; i++) for (const v of [-1, 1]) softLine(ctx, [{ x: 480 + i * 98, y: 724 }, { x: 590 + i * 98, y: 724 + v * 80 }], 3.4, v < 0 ? '#e2f7a4' : '#245f2c', 0.6, 1);
    softLine(ctx, [{ x: 420, y: 728 }, { x: 1000, y: 728 }, { x: 1660, y: 700 }], 8, '#e9fab4', 0.9, 2);
  });
  inkLine(ctx, shape, 3, 0.9, boil, true);
  if (mark > 0.01) {
    ctx.save();
    ctx.globalAlpha = mark;
    const [a, b, y] = [785, 1215, 905];
    taper(ctx, [{ x: a, y }, { x: b, y }], 12, 12, '#c22a22', 1);
    for (const [x, d] of [[a, 1], [b, -1]] as const) fillShape(ctx, [{ x: x - d * 6, y }, { x: x + d * 34, y: y - 26 }, { x: x + d * 34, y: y + 26 }], '#c22a22');
    ctx.restore();
  }
}

/** The island in evening light, behind the arrival. */
export function drawEvening(ctx: CanvasRenderingContext2D): void {
  ctx.drawImage(bake('evening', 1920, 1080, (c) => {
    fillFrame(c, vertical(c, 0, 700, [[0, '#5a7fc4'], [0.4, '#f2a58c'], [0.75, '#ffd27a'], [1, '#fff0b4']]));
    dab(c, 1420, 480, 620, '255,240,170', 0.9);
    dab(c, 1420, 480, 110, '255,255,240', 1);
    for (const [x, y, w] of [[420, 200, 640], [1100, 130, 520], [1700, 280, 480]] as const) cloud(c, x, y, w, '255,214,190', 0.5, w);
    c.fillStyle = vertical(c, 600, 800, [[0, '#ffdc9a'], [1, '#4f9ab0']]);
    c.fillRect(0, 610, 1920, 300);
    for (let i = 0; i < 70; i++) softLine(c, [{ x: 1420 + (((i * 97) % 400) - 200) * (0.4 + i / 70), y: 616 + i * 2.5 }, { x: 1470 + (((i * 97) % 400) - 200) * (0.4 + i / 70), y: 616 + i * 2.5 }], 3, '#fffbe0', 0.8, 1);
    paintHill(c, ridge(61, 640, 90, -40, 1100), { top: '#4f8a70', foot: '#86a878', depth: 300, trees: 260, size: 20, seed: 61, ink: 0.7 });
    paintHill(c, ridge(67, 800, 60), { top: '#2f6b3f', foot: '#1e4a2c', depth: 420, trees: 380, size: 40, seed: 67, ink: 0.9 });
  }), 0, 0);
}
