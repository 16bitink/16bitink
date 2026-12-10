import { createRng } from '../../../src/logic/rng';
import { rgba } from '../../../src/art/wash';
import { makeCanvas } from '../../../src/art/pen';
import { BRACKET_X, INSULATOR, POLE, poleR, type Wire, WIRE_B, WIRE_C, wireY } from './geometry';

/**
 * The pole scene's painting in world px: a soft overcast sky over a blurred
 * green forest (baked once, a margin round the frame for the close shots),
 * the tapering concrete pole with its stains and speckle, the stacked
 * ribbed insulator on top, the two brackets on its left, and the wires.
 */
export const INK_LINE = '#1d1a17';
export const BG_MARGIN = 140;

function soft(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, colour: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(colour, alpha));
  g.addColorStop(0.55, rgba(colour, alpha * 0.7));
  g.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

/** The sky and the forest, `tone` 0 day .. 1 the replay's cool memory wash. */
export function paintBackground(seed: number): HTMLCanvasElement {
  const w = 1080 + BG_MARGIN * 2;
  const h = 1920 + BG_MARGIN * 2;
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.translate(BG_MARGIN, BG_MARGIN);
  const sky = ctx.createLinearGradient(0, -BG_MARGIN, 0, 1500);
  sky.addColorStop(0, '#9fadb8');
  sky.addColorStop(0.35, '#bcc5c9');
  sky.addColorStop(0.7, '#d8dbd4');
  sky.addColorStop(1, '#e2e1d4');
  ctx.fillStyle = sky;
  ctx.fillRect(-BG_MARGIN, -BG_MARGIN, w, h);
  const rng = createRng(seed);
  // Soft cloud banks: pale and grey washes.
  for (let i = 0; i < 26; i++) {
    const x = -100 + rng() * 1280;
    const y = -100 + rng() * 1200;
    const r = 160 + rng() * 260;
    soft(ctx, x, y, r, r * 0.45, rng() < 0.6 ? '#eef0ec' : '#8e9aa5', 0.25 + rng() * 0.25);
  }
  // The forest at the bottom and up the sides, out of focus: layers of soft canopy blobs, darker and nearer lower down.
  const layers: readonly (readonly [number, string, string])[] = [
    [1230, '#7f9a78', '#a7b89c'],
    [1380, '#5e7d55', '#8aa27a'],
    [1560, '#45633f', '#6f8c5f'],
    [1760, '#2f4a2c', '#4f6b43'],
  ];
  layers.forEach(([top, deep, lit], li) => {
    for (let i = 0; i < 46; i++) {
      const x = -120 + rng() * 1320;
      const edge = Math.min(1, Math.abs(x - 540) / 540);
      const y = top - 260 * edge * edge * (1 - li * 0.2) + rng() * 140;
      const r = 90 + rng() * 120;
      soft(ctx, x, y + r * 0.3, r * 1.3, r, deep, 0.85);
      soft(ctx, x - r * 0.25, y, r * 0.8, r * 0.6, lit, 0.4);
    }
    ctx.fillStyle = deep;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-BG_MARGIN, top + 200, w, h);
    ctx.globalAlpha = 1;
  });
  // A light haze over the far trees.
  const haze = ctx.createLinearGradient(0, 1000, 0, 1500);
  haze.addColorStop(0, 'rgba(226,225,212,0)');
  haze.addColorStop(0.45, 'rgba(226,225,212,0.45)');
  haze.addColorStop(1, 'rgba(226,225,212,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(-BG_MARGIN, 1000, w, 500);
  return canvas;
}

/** The pole's outline: left edge down, right edge up. */
export function poleShape(bottom = 2100): { x: number; y: number }[] {
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  for (let y = POLE.top; y <= bottom; y += 40) {
    left.push({ x: POLE.x - poleR(y), y });
    right.push({ x: POLE.x + poleR(y), y });
  }
  return [...left, ...right.reverse()];
}

function pathOf(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

/** The concrete pole, its texture baked once (world px, from POLE.top down). */
export function paintPoleTexture(seed: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(400, 1300);
  const ox = POLE.x - 200;
  const oy = POLE.top;
  ctx.translate(-ox, -oy);
  const shape = poleShape(oy + 1300);
  ctx.save();
  pathOf(ctx, shape);
  ctx.clip();
  const g = ctx.createLinearGradient(POLE.x - 140, 0, POLE.x + 140, 0);
  g.addColorStop(0, '#8d8a82');
  g.addColorStop(0.16, '#c9c6bc');
  g.addColorStop(0.34, '#d3d0c6');
  g.addColorStop(0.62, '#a9a69c');
  g.addColorStop(0.86, '#77746c');
  g.addColorStop(1, '#5e5b55');
  ctx.fillStyle = g;
  ctx.fillRect(ox, oy, 400, 1300);
  const rng = createRng(seed);
  // Weather stains running down, and the speckle of the aggregate.
  for (let i = 0; i < 14; i++) {
    const x = POLE.x - 110 + rng() * 220;
    const y = oy + rng() * 1200;
    soft(ctx, x, y, 22 + rng() * 30, 90 + rng() * 160, rng() < 0.5 ? '#6f6b60' : '#e2dfd4', 0.16 + rng() * 0.12);
  }
  for (let i = 0; i < 2400; i++) {
    const x = POLE.x - 140 + rng() * 280;
    const y = oy + rng() * 1300;
    ctx.fillStyle = rng() < 0.55 ? 'rgba(60,56,50,0.28)' : 'rgba(250,248,240,0.35)';
    ctx.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 2);
  }
  // A couple of hairline cracks and the form seam.
  ctx.strokeStyle = 'rgba(40,36,32,0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    let x = POLE.x - 60 + rng() * 120;
    let y = oy + 100 + rng() * 1000;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += (rng() - 0.5) * 10;
      y += 10 + rng() * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70,66,60,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(POLE.x + 28, oy);
  ctx.lineTo(POLE.x + 38, oy + 1300);
  ctx.stroke();
  ctx.restore();
  return canvas;
}

export function drawPole(ctx: CanvasRenderingContext2D, tex: HTMLCanvasElement, glow = 0): void {
  ctx.drawImage(tex, POLE.x - 200, POLE.top);
  const shape = poleShape(POLE.top + 1300);
  if (glow > 0) {
    ctx.save();
    pathOf(ctx, shape);
    ctx.clip();
    const g = ctx.createLinearGradient(0, POLE.top, 0, POLE.top + 1300);
    g.addColorStop(0, rgba('#bfe8ff', 0.55 * glow));
    g.addColorStop(Math.min(1, 0.3 + 0.7 * glow), rgba('#7fd0ff', 0.35 * glow));
    g.addColorStop(1, rgba('#7fd0ff', 0));
    ctx.fillStyle = g;
    ctx.fillRect(POLE.x - 200, POLE.top, 400, 1300);
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(POLE.x - poleR(POLE.top + 1300), POLE.top + 1300);
  ctx.lineTo(POLE.x - POLE.rTop, POLE.top);
  ctx.lineTo(POLE.x + POLE.rTop, POLE.top);
  ctx.lineTo(POLE.x + poleR(POLE.top + 1300), POLE.top + 1300);
  ctx.stroke();
  ctx.restore();
}

/** One ribbed disc seen a little from below: its underside darker, a glaze highlight on its rim. */
function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, depth: number): void {
  const ry = r * 0.24;
  ctx.save();
  // The underside (seen from below), then the rim band.
  const under = ctx.createRadialGradient(x - r * 0.2, y + ry * 0.4, 2, x, y + ry * 0.3, r);
  under.addColorStop(0, '#7a8084');
  under.addColorStop(0.7, '#5d6367');
  under.addColorStop(1, '#43484c');
  ctx.fillStyle = under;
  ctx.beginPath();
  ctx.ellipse(x, y + depth, r, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  const rim = ctx.createLinearGradient(x - r, 0, x + r, 0);
  rim.addColorStop(0, '#8c9396');
  rim.addColorStop(0.25, '#d4d9da');
  rim.addColorStop(0.55, '#a7aeb1');
  rim.addColorStop(1, '#5d6468');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(x, y, r, ry, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, y + depth);
  ctx.ellipse(x, y + depth, r, ry, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = '#eef2f2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + depth * 0.5, r * 0.92, ry, 0, Math.PI * 0.62, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}

/** A stack of discs on a core rod from `base` up to `top` (world px). */
function stack(ctx: CanvasRenderingContext2D, x: number, base: number, top: number, n: number, r: number): void {
  const rod = ctx.createLinearGradient(x - r * 0.3, 0, x + r * 0.3, 0);
  rod.addColorStop(0, '#6c7276');
  rod.addColorStop(0.35, '#b9c0c2');
  rod.addColorStop(1, '#50565a');
  ctx.save();
  ctx.fillStyle = rod;
  ctx.fillRect(x - r * 0.3, top, r * 0.6, base - top);
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - r * 0.3, top, r * 0.6, base - top);
  ctx.restore();
  const step = (base - top) / n;
  for (let i = 0; i < n; i++) disc(ctx, x, top + step * (i + 0.45), r * (i === n - 1 ? 0.9 : 1), step * 0.32);
  // The clamp on top that holds the wire.
  ctx.save();
  ctx.fillStyle = '#4a4f53';
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - r * 0.42, top - 12, r * 0.84, 16, 5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawInsulator(ctx: CanvasRenderingContext2D): void {
  stack(ctx, INSULATOR.x, INSULATOR.base, INSULATOR.top, INSULATOR.discs, INSULATOR.r);
}

/** The brackets on the pole's left with their small insulators (wires B and C ride on top). */
export function drawBrackets(ctx: CanvasRenderingContext2D): void {
  for (const w of [WIRE_B, WIRE_C]) {
    const top = wireY(w, BRACKET_X) + w.r;
    const armY = top + 52;
    ctx.save();
    const g = ctx.createLinearGradient(0, armY - 8, 0, armY + 10);
    g.addColorStop(0, '#9aa0a3');
    g.addColorStop(1, '#4c5155');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(BRACKET_X - 22, armY - 7, POLE.x - BRACKET_X + 10, 15);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    stack(ctx, BRACKET_X, armY - 6, top, 3, 22);
  }
}

/** A wire across the frame: a dark cable with a soft highlight along its top. */
export function drawWire(ctx: CanvasRenderingContext2D, w: Wire, x0 = -200, x1 = 1300, glow = 0): void {
  const pts: { x: number; y: number }[] = [];
  for (let x = x0; x <= x1; x += 20) pts.push({ x, y: wireY(w, x) });
  const line = (width: number, colour: string, dy = 0): void => {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y + dy) : ctx.lineTo(p.x, p.y + dy)));
    ctx.stroke();
    ctx.restore();
  };
  if (glow > 0) {
    line(w.r * 9, rgba('#8fd8ff', 0.18 * glow));
    line(w.r * 5, rgba('#bfeaff', 0.35 * glow));
  }
  line(w.r * 2 + 2, INK_LINE);
  line(w.r * 2 - 1, '#3b3d40');
  line(w.r * 0.7, 'rgba(200,206,210,0.55)', -w.r * 0.45);
  if (glow > 0) line(w.r * 1.2, rgba('#e9fbff', 0.8 * glow));
}

export { soft };
